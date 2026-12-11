package com.companywiseprep.algomaster;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.companywiseprep.academy.LessonProgress;
import com.companywiseprep.academy.LessonProgressRepository;
import com.companywiseprep.algomaster.AlgoMasterCatalog.Item;
import com.companywiseprep.algomaster.AlgoMasterCatalog.Section;
import com.companywiseprep.algomaster.AlgoMasterCatalog.Track;
import com.companywiseprep.notes.CardService;
import com.companywiseprep.notes.CardService.CardView;
import com.companywiseprep.notes.CardSource;
import com.companywiseprep.notes.ReviewCard;
import com.companywiseprep.notes.ReviewCardRepository;
import com.companywiseprep.progress.Progress;
import com.companywiseprep.progress.ProgressRepository;
import com.companywiseprep.web.NotFoundException;

/**
 * The AlgoMaster lists with Akhil's own ticks and notes. A tick is kept here only: it never writes bank progress or lesson
 * progress. Those are read, so each item also shows whether its bank question and its lessons are done.
 */
@Service
public class AlgoMasterService {

	public static final int NOTE_MAX = 2_000;

	private final AlgoMasterCatalog catalog;
	private final AlgoMasterItemRepository items;
	private final ProgressRepository progress;
	private final LessonProgressRepository lessonProgress;
	private final ReviewCardRepository reviewCards;
	private final CardService cards;
	private final Clock clock;
	private final TransactionTemplate tx;

	public AlgoMasterService(AlgoMasterCatalog catalog, AlgoMasterItemRepository items, ProgressRepository progress,
			LessonProgressRepository lessonProgress, ReviewCardRepository reviewCards, CardService cards, Clock clock,
			PlatformTransactionManager transactions) {
		this.catalog = catalog;
		this.items = items;
		this.progress = progress;
		this.lessonProgress = lessonProgress;
		this.reviewCards = reviewCards;
		this.cards = cards;
		this.clock = clock;
		this.tx = new TransactionTemplate(transactions);
	}

	public record TrackInfo(String id, String title) {
	}

	/**
	 * @param done      Akhil's own tick
	 * @param bankDone  the bank question the item points to is done
	 * @param lessonDone the item has lessons and every one is done
	 */
	public record ItemView(String id, String title, String kind, String difficulty, boolean in150, String algomaster,
			String leetcode, String github, String question, List<String> lessons, boolean done, String note,
			boolean bankDone, boolean lessonDone, boolean inReview) {
	}

	public record SectionView(String id, String title, int done, int total, List<ItemView> items) {
	}

	public record TrackView(String id, String title, String source, List<SectionView> sections) {
	}

	public List<TrackInfo> tracks() {
		return catalog.tracks().stream().map(id -> catalog.track(id).orElseThrow()).map(t -> new TrackInfo(t.id(), t.title()))
				.toList();
	}

	@Transactional(readOnly = true)
	public TrackView view(String track) {
		Track t = requireTrack(track);
		Map<String, AlgoMasterItem> rows = items.findByTrack(track).stream()
				.collect(Collectors.toMap(AlgoMasterItem::getItemId, Function.identity()));
		Set<String> done = progress.findAllById(all(t).map(Item::question).filter(q -> q != null).toList()).stream()
				.filter(Progress::isDone).map(Progress::getQuestionSlug).collect(Collectors.toSet());
		Set<String> lessonsDone = lessonProgress.findAllById(all(t).flatMap(i -> i.lessons().stream()).distinct().toList())
				.stream().filter(LessonProgress::isDone).map(LessonProgress::getModuleId).collect(Collectors.toSet());
		Set<Long> reviewed = reviewCards.findBySourceKind(CardSource.ALGOMASTER).stream().map(ReviewCard::getSourceId)
				.collect(Collectors.toSet());
		List<SectionView> sections = t.sections().stream().map(s -> section(s, rows, done, lessonsDone, reviewed)).toList();
		return new TrackView(t.id(), t.title(), t.source(), sections);
	}

	/**
	 * Sets the tick and/or note of one item; a null field is left as it was and a blank note clears it.
	 * The item's review card, if any, gets the new note on its back in the same transaction. Two first ticks of one item can
	 * race (two tabs): the loser's insert hits the unique key, so it is retried once and finds the winner's row.
	 */
	public ItemView set(String track, String itemId, Boolean done, String note) {
		Item item = requireItem(track, itemId);
		try {
			tx.executeWithoutResult(status -> apply(track, item, done, note));
		} catch (DataIntegrityViolationException raced) {
			tx.executeWithoutResult(status -> apply(track, item, done, note));
		}
		return itemView(track, item);
	}

	/** Makes the item's review card, or returns the one it has: asking again changes nothing. */
	public CardView addToReview(String track, String itemId) {
		Item item = requireItem(track, itemId);
		long rowId = rowId(track, itemId);
		AlgoMasterItem row = items.findById(rowId).orElseThrow();
		String moduleId = item.lessons().isEmpty() ? null : item.lessons().get(0);
		return cards.forAlgoMaster(rowId, moduleId, item.title(), back(item, row.getNote()));
	}

	private ItemView itemView(String track, Item item) {
		return view(track).sections().stream().flatMap(s -> s.items().stream()).filter(v -> v.id().equals(item.id())).findFirst()
				.orElseThrow();
	}

	private long rowId(String track, String itemId) {
		try {
			return tx.execute(status -> row(track, itemId).getId());
		} catch (DataIntegrityViolationException raced) {
			return tx.execute(status -> row(track, itemId).getId());
		}
	}

	private void apply(String track, Item item, Boolean done, String note) {
		AlgoMasterItem row = row(track, item.id());
		if (done != null) row.setDone(done);
		if (note != null) {
			String clean = note.replace("\u0000", "").strip();
			row.setNote(clean.isEmpty() ? null : clean);
		}
		row.setUpdatedAt(Instant.now(clock));
		items.saveAndFlush(row);
		if (note != null) cards.refreshAlgoMasterBack(row.getId(), back(item, row.getNote()));
	}

	private AlgoMasterItem row(String track, String itemId) {
		return items.findByTrackAndItemId(track, itemId).orElseGet(() -> {
			AlgoMasterItem fresh = new AlgoMasterItem();
			fresh.setTrack(track);
			fresh.setItemId(itemId);
			fresh.setUpdatedAt(Instant.now(clock));
			return items.saveAndFlush(fresh);
		});
	}

	private static SectionView section(Section s, Map<String, AlgoMasterItem> rows, Set<String> bankDone,
			Set<String> lessonsDone, Set<Long> reviewed) {
		List<ItemView> views = s.items().stream().map(i -> {
			AlgoMasterItem row = rows.get(i.id());
			return new ItemView(i.id(), i.title(), i.kind(), i.difficulty(), i.in150(), i.algomaster(), i.leetcode(),
					i.github(),
					i.question(), i.lessons(), row != null && row.isDone(), row == null ? null : row.getNote(),
					i.question() != null && bankDone.contains(i.question()),
					!i.lessons().isEmpty() && lessonsDone.containsAll(i.lessons()),
					row != null && reviewed.contains(row.getId()));
		}).toList();
		return new SectionView(s.id(), s.title(), (int) views.stream().filter(ItemView::done).count(), views.size(), views);
	}

	/** The item's links, one per line, then Akhil's note. */
	private static String back(Item item, String note) {
		return Stream.of(item.algomaster(), item.leetcode(), item.github(), note == null ? null : "My note: " + note)
				.filter(s -> s != null && !s.isBlank()).collect(Collectors.joining("\n"));
	}

	private static Stream<Item> all(Track t) {
		return t.sections().stream().flatMap(s -> s.items().stream());
	}

	private Track requireTrack(String track) {
		return catalog.track(track).orElseThrow(() -> new NotFoundException("No AlgoMaster track " + track));
	}

	private Item requireItem(String track, String itemId) {
		requireTrack(track);
		return catalog.item(track, itemId).orElseThrow(() -> new NotFoundException("No item " + itemId + " in " + track));
	}
}
