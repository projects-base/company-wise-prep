package com.companywiseprep.academy;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.companywiseprep.web.NotFoundException;

@Service
public class AcademyService {

	/** The path the overview leads with and module pages step through. */
	static final String MAIN_PATH = "zero-to-pro";

	private final AcademyTrackRepository tracks;
	private final AcademyModuleRepository modules;
	private final AcademyPathRepository paths;
	private final LessonProgressRepository progress;
	private final Clock clock;

	public AcademyService(AcademyTrackRepository tracks, AcademyModuleRepository modules,
			AcademyPathRepository paths, LessonProgressRepository progress, Clock clock) {
		this.tracks = tracks;
		this.modules = modules;
		this.paths = paths;
		this.progress = progress;
		this.clock = clock;
	}

	/**
	 * @param ready every prerequisite is done — a suggestion, never a lock
	 * @param quizzes how many click-to-answer questions the lesson has (the Game turns them into a drill)
	 */
	public record ModuleSummary(String id, String code, String trackId, String title, int level, int minutes,
			List<String> prerequisites, boolean written, boolean done, boolean ready, int quizzes) {
	}

	public record TrackView(String id, String code, String title, String description, List<ModuleSummary> modules) {
	}

	/** @param next the first module on the path that isn't done yet (null when finished) */
	public record PathView(String id, String title, String description, List<String> modules, int done,
			String next) {
	}

	public record Overview(List<PathView> paths, List<TrackView> tracks, int done, int total, int written) {
	}

	public record Ref(String id, String code, String title, boolean done) {
	}

	public record ModuleView(ModuleSummary module, String trackTitle, String lesson, List<Ref> prerequisites,
			List<Ref> unlocks, Ref previous, Ref next, int pathPosition, int pathLength, List<String> partsDone) {
	}

	/** A started lesson as the plan sees it: done, and how many of its current "## " parts are ticked off. */
	public record LessonStatus(String id, String code, boolean done, int parts, int partsDone) {
	}

	/** Every lesson with progress (done, or a part ticked), so plan sessions naming a lesson can follow it. */
	@Transactional(readOnly = true)
	public List<LessonStatus> lessonStatus() {
		Map<String, LessonProgress> byId = progress.findAll().stream()
				.collect(Collectors.toMap(LessonProgress::getModuleId, Function.identity()));
		return modules.findAllById(byId.keySet()).stream()
				.sorted(Comparator.comparingInt(AcademyModule::getOrdinal))
				.map(m -> {
					List<String> titles = LessonParts.titles(m.getLesson());
					LessonProgress p = byId.get(m.getId());
					// Ticks on parts since renamed or removed don't count.
					int ticked = (int) parts(p).stream().filter(titles::contains).count();
					return new LessonStatus(m.getId(), m.getCode(), p.isDone(), titles.size(), ticked);
				})
				.toList();
	}

	@Transactional(readOnly = true)
	public Overview overview() {
		Set<String> done = doneIds();
		List<AcademyModule> all = modules.findAll();
		Map<String, List<ModuleSummary>> byTrack = all.stream()
				.sorted(Comparator.comparingInt(AcademyModule::getOrdinal))
				.map(m -> summary(m, done))
				.collect(Collectors.groupingBy(ModuleSummary::trackId));
		List<TrackView> trackViews = tracks.findAll().stream()
				.sorted(Comparator.comparingInt(AcademyTrack::getOrdinal))
				.map(t -> new TrackView(t.getId(), t.getCode(), t.getTitle(), t.getDescription(),
						byTrack.getOrDefault(t.getId(), List.of())))
				.toList();
		List<PathView> pathViews = paths.findAll().stream()
				.sorted(Comparator.comparingInt(AcademyPath::getOrdinal))
				.map(p -> {
					List<String> ids = split(p.getModules());
					return new PathView(p.getId(), p.getTitle(), p.getDescription(), ids,
							(int) ids.stream().filter(done::contains).count(),
							ids.stream().filter(id -> !done.contains(id)).findFirst().orElse(null));
				})
				.toList();
		int written = (int) all.stream().filter(m -> !m.getLesson().isBlank()).count();
		return new Overview(pathViews, trackViews, (int) all.stream().filter(m -> done.contains(m.getId())).count(),
				all.size(), written);
	}

	@Transactional(readOnly = true)
	public ModuleView module(String idOrCode) {
		AcademyModule m = find(idOrCode);
		String id = m.getId();
		Set<String> done = doneIds();
		Map<String, AcademyModule> byId = modules.findAll().stream()
				.collect(Collectors.toMap(AcademyModule::getId, Function.identity()));
		Function<String, Ref> ref = x -> byId.containsKey(x) ? new Ref(x, byId.get(x).getCode(), byId.get(x).getTitle(), done.contains(x)) : null;

		List<String> path = paths.findById(MAIN_PATH).map(p -> split(p.getModules())).orElse(List.of());
		int pos = path.indexOf(id);
		Ref prev = pos > 0 ? ref.apply(path.get(pos - 1)) : null;
		Ref next = pos >= 0 && pos < path.size() - 1 ? ref.apply(path.get(pos + 1)) : null;

		List<Ref> unlocks = byId.values().stream()
				.filter(o -> split(o.getPrerequisites()).contains(id))
				.sorted(Comparator.comparing(AcademyModule::getId))
				.map(o -> ref.apply(o.getId()))
				.toList();
		String trackTitle = tracks.findById(m.getTrackId()).map(AcademyTrack::getTitle).orElse(m.getTrackId());
		return new ModuleView(summary(m, done), trackTitle, m.getLesson(),
				split(m.getPrerequisites()).stream().map(ref).filter(r -> r != null).toList(),
				unlocks, prev, next, pos + 1, path.size(),
				progress.findById(id).map(AcademyService::parts).orElse(List.of()));
	}

	/** Ticks one "## " part of a lesson on or off; the lesson's own done flag is left alone. */
	@Transactional
	public List<String> setPartDone(String idOrCode, String part, boolean isDone) {
		String title = part == null ? "" : part.strip();
		if (title.isEmpty() || title.contains("\n")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "part must be a single non-blank title");
		String id = find(idOrCode).getId();
		LessonProgress p = progress.findById(id).orElseGet(() -> new LessonProgress(id));
		Set<String> parts = new LinkedHashSet<>(parts(p));
		if (isDone) parts.add(title);
		else parts.remove(title);
		p.setPartsDone(String.join("\n", parts));
		p.setUpdatedAt(Instant.now(clock));
		progress.save(p);
		return List.copyOf(parts);
	}

	private static List<String> parts(LessonProgress p) {
		return p.getPartsDone() == null || p.getPartsDone().isBlank() ? List.of()
				: Arrays.stream(p.getPartsDone().split("\n")).filter(s -> !s.isBlank()).toList();
	}

	@Transactional
	public ModuleSummary setDone(String idOrCode, boolean isDone) {
		AcademyModule m = find(idOrCode);
		String id = m.getId();
		LessonProgress p = progress.findById(id).orElseGet(() -> new LessonProgress(id));
		p.setDone(isDone);
		p.setDoneOn(isDone ? LocalDate.now(clock) : null);
		p.setUpdatedAt(Instant.now(clock));
		progress.save(p);
		return summary(m, doneIds());
	}

	/** By id (A2) or display code (JAVA-JVM-2), so links written with either work. */
	private AcademyModule find(String idOrCode) {
		return modules.findById(idOrCode).or(() -> modules.findByCode(idOrCode))
				.orElseThrow(() -> new NotFoundException("No module " + idOrCode));
	}

	private ModuleSummary summary(AcademyModule m, Set<String> done) {
		List<String> pre = split(m.getPrerequisites());
		return new ModuleSummary(m.getId(), m.getCode(), m.getTrackId(), m.getTitle(), m.getLevel(), m.getMinutes(), pre,
				!m.getLesson().isBlank(), done.contains(m.getId()), done.containsAll(pre), quizzes(m.getLesson()));
	}

	private static int quizzes(String lesson) {
		return (int) lesson.lines().filter(l -> l.strip().equals("```quiz")).count();
	}

	private Set<String> doneIds() {
		return progress.findAll().stream().filter(LessonProgress::isDone).map(LessonProgress::getModuleId)
				.collect(Collectors.toSet());
	}

	private static List<String> split(String csv) {
		return csv == null || csv.isBlank() ? List.of()
				: Arrays.stream(csv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
	}
}
