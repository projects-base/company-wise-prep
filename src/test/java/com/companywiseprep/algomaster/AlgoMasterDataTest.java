package com.companywiseprep.algomaster;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import com.companywiseprep.data.Yaml;

class AlgoMasterDataTest {

	private static final Path DATA = Path.of("./data");
	private static final Set<String> TRACKS = Set.of("dsa", "lld", "system-design");
	private static final Set<String> ITEM_KEYS = Set.of("id", "title", "kind", "difficulty", "in150", "algomaster", "leetcode",
			"github", "question", "lessons");
	private static final Set<String> SECTION_KEYS = Set.of("id", "title", "items");
	private static final Set<String> TOP_KEYS = Set.of("track", "title", "source", "fetched", "sections");

	private static Set<String> questionSlugs;
	private static Set<String> moduleIds;

	@BeforeAll
	static void loadReferences() throws IOException {
		try (Stream<Path> files = Files.walk(DATA.resolve("questions"))) {
			questionSlugs = files.filter(p -> p.toString().endsWith(".yaml"))
					.map(p -> p.getFileName().toString().replaceFirst("\\.yaml$", "")).collect(Collectors.toSet());
		}
		Map<String, Object> curriculum = Yaml.load(Files.readString(DATA.resolve("academy/curriculum.yaml")));
		moduleIds = new HashSet<>();
		for (Map<String, Object> track : Yaml.maps(curriculum.get("tracks"))) {
			Yaml.maps(track.get("modules")).forEach(m -> moduleIds.add(Yaml.str(m.get("id"))));
		}
	}

	private static Map<String, Object> load(String file) throws IOException {
		return Yaml.load(Files.readString(DATA.resolve("algomaster/" + file + ".yaml")));
	}

	private static List<Map<String, Object>> items(Map<String, Object> doc) {
		return Yaml.maps(doc.get("sections")).stream().flatMap(s -> Yaml.maps(s.get("items")).stream()).toList();
	}

	@ParameterizedTest
	@ValueSource(strings = { "dsa", "lld", "system-design" })
	void fileHasValidShapeAndReferences(String file) throws IOException {
		Map<String, Object> doc = load(file);
		assertThat(doc.keySet()).isSubsetOf(TOP_KEYS);
		assertThat(Yaml.str(doc.get("track"))).isEqualTo(file).isIn(TRACKS);

		List<Map<String, Object>> sections = Yaml.maps(doc.get("sections"));
		assertThat(sections).isNotEmpty();
		Set<String> sectionIds = new HashSet<>();
		Set<String> itemIds = new HashSet<>();
		for (Map<String, Object> section : sections) {
			assertThat(section.keySet()).isSubsetOf(SECTION_KEYS);
			assertThat(sectionIds.add(Yaml.str(section.get("id")))).as("duplicate section %s", section.get("id")).isTrue();
		}
		for (Map<String, Object> item : items(doc)) {
			assertThat(item.keySet()).as("keys of %s", item.get("id")).isSubsetOf(ITEM_KEYS);
			assertThat(itemIds.add(Yaml.str(item.get("id")))).as("duplicate item %s", item.get("id")).isTrue();
			assertThat(Yaml.str(item.get("title"))).isNotBlank();
			assertThat(Yaml.str(item.get("kind"))).isIn("problem", "lesson");
			assertThat(Yaml.str(item.get("algomaster"))).startsWith("https://algomaster.io/");
			if (item.get("leetcode") != null) {
				assertThat(Yaml.str(item.get("leetcode"))).startsWith("https://leetcode.com/problems/");
			}
			if (item.get("github") != null) {
				assertThat(Yaml.str(item.get("github"))).startsWith("https://github.com/");
			}
			if (item.get("difficulty") != null) {
				assertThat(Yaml.str(item.get("difficulty"))).isIn("easy", "medium", "hard");
			}
			if (item.get("question") != null) {
				assertThat(questionSlugs).as("question of %s", item.get("id")).contains(Yaml.str(item.get("question")));
			}
			assertThat(moduleIds).as("lessons of %s", item.get("id")).containsAll(Yaml.strings(item.get("lessons")));
		}
	}

	@ParameterizedTest
	@ValueSource(strings = { "dsa" })
	void dsaHasThreeHundredProblemsAndTheFiftyList(String file) throws IOException {
		List<Map<String, Object>> items = items(load(file));
		assertThat(items.size()).isBetween(280, 320);
		assertThat(items.stream().filter(i -> Boolean.TRUE.equals(i.get("in150"))).count()).isGreaterThanOrEqualTo(120);
	}

	@ParameterizedTest
	@ValueSource(strings = { "lld" })
	void lldHasAtLeastSeventyFiveItems(String file) throws IOException {
		assertThat(items(load(file)).size()).isGreaterThanOrEqualTo(75);
	}

	@ParameterizedTest
	@ValueSource(strings = { "system-design" })
	void systemDesignHasAtLeastOneFiftyItems(String file) throws IOException {
		assertThat(items(load(file)).size()).isGreaterThanOrEqualTo(150);
	}
}
