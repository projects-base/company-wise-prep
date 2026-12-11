package com.companywiseprep.algomaster;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.companywiseprep.data.Yaml;

/** The AlgoMaster lists (data/algomaster/*.yaml), read once at startup and held unchanged. */
@Component
public class AlgoMasterCatalog {

	private static final List<String> FILES = List.of("dsa", "lld", "system-design");

	public record Item(String id, String title, String kind, String difficulty, boolean in150, String algomaster,
			String leetcode, String github, String question, List<String> lessons) {
	}

	public record Section(String id, String title, List<Item> items) {
	}

	public record Track(String id, String title, String source, List<Section> sections) {
	}

	private final Map<String, Track> tracks = new LinkedHashMap<>();

	public AlgoMasterCatalog(@Value("${prep.data-dir}") Path dataDir) {
		for (String file : FILES) {
			Path path = dataDir.resolve("algomaster").resolve(file + ".yaml");
			try {
				Track t = parse(Yaml.load(Files.readString(path)));
				tracks.put(t.id(), t);
			} catch (IOException e) {
				throw new UncheckedIOException("Cannot read " + path.toAbsolutePath(), e);
			}
		}
	}

	public List<String> tracks() {
		return List.copyOf(tracks.keySet());
	}

	public Optional<Track> track(String id) {
		return Optional.ofNullable(tracks.get(id));
	}

	public Optional<Item> item(String track, String itemId) {
		return track(track).stream().flatMap(t -> t.sections().stream()).flatMap(s -> s.items().stream())
				.filter(i -> i.id().equals(itemId)).findFirst();
	}

	private static Track parse(Map<String, Object> doc) {
		List<Section> sections = Yaml.maps(doc.get("sections")).stream().map(s -> new Section(Yaml.str(s.get("id")),
				Yaml.str(s.get("title")), Yaml.maps(s.get("items")).stream().map(AlgoMasterCatalog::item).toList())).toList();
		return new Track(Yaml.str(doc.get("track")), Yaml.str(doc.get("title")), Yaml.str(doc.get("source")), sections);
	}

	private static Item item(Map<String, Object> m) {
		return new Item(Yaml.str(m.get("id")), Yaml.str(m.get("title")), Yaml.str(m.get("kind")), Yaml.str(m.get("difficulty")),
				Boolean.TRUE.equals(m.get("in150")), Yaml.str(m.get("algomaster")), Yaml.str(m.get("leetcode")),
				Yaml.str(m.get("github")), Yaml.str(m.get("question")), List.copyOf(Yaml.strings(m.get("lessons"))));
	}
}
