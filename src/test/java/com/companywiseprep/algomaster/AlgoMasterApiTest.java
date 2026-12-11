package com.companywiseprep.algomaster;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.companywiseprep.academy.LessonProgressRepository;
import com.companywiseprep.notes.ReviewCardRepository;
import com.companywiseprep.progress.ProgressRepository;
import com.companywiseprep.review.ReviewEngine;
import com.companywiseprep.settings.SettingsService;
import com.companywiseprep.settings.SettingsService.Reviewer;

@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:h2:mem:algomaster;DB_CLOSE_DELAY=-1",
		"prep.data-dir=./data"})
@AutoConfigureMockMvc
class AlgoMasterApiTest {

	/** The first item of dsa.yaml: it names a bank question. */
	private static final String SECTION = "arrays-and-strings-basics";
	private static final String ITEM = "longest-common-prefix";
	private static final String QUESTION = "longest-common-prefix";
	private static final String ITEM_URL = "/api/algomaster/dsa/" + ITEM;

	@Autowired
	MockMvc mvc;

	@Autowired
	AlgoMasterItemRepository items;

	@Autowired
	ReviewCardRepository cards;

	@Autowired
	ProgressRepository progress;

	@Autowired
	LessonProgressRepository lessonProgress;

	@MockitoSpyBean
	SettingsService settings;

	@MockitoSpyBean
	ReviewEngine engine;

	@BeforeEach
	void clean() {
		items.deleteAll();
		cards.deleteAll();
		progress.deleteAll();
		lessonProgress.deleteAll();
		reset(engine, settings);
		doReturn(Reviewer.OFFLINE).when(settings).effectiveReviewer();
	}

	private ResultActions send(String url, String body) throws Exception {
		return mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private ResultActions item() throws Exception {
		return mvc.perform(get("/api/algomaster/dsa"));
	}


	@Test
	void listsThreeTracks() throws Exception {
		mvc.perform(get("/api/algomaster")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[0].id").value("dsa"));
	}

	@Test
	void trackViewHasSectionsInFileOrder() throws Exception {
		item().andExpect(status().isOk()).andExpect(jsonPath("$.id").value("dsa"))
				.andExpect(jsonPath("$.sections[0].id").value(SECTION))
				.andExpect(jsonPath("$.sections[0].items[0].id").value(ITEM))
				.andExpect(jsonPath("$.sections[0].items[0].done").value(false));
	}

	@Test
	void tickAndUntick() throws Exception {
		send(ITEM_URL, "{\"done\":true}").andExpect(status().isOk()).andExpect(jsonPath("$.done").value(true));
		item().andExpect(jsonPath("$.sections[0].done").value(1));
		send(ITEM_URL, "{\"done\":false}").andExpect(status().isOk()).andExpect(jsonPath("$.done").value(false));
		item().andExpect(jsonPath("$.sections[0].done").value(0));
	}

	@Test
	void tickNeverTouchesProgress() throws Exception {
		send(ITEM_URL, "{\"done\":true}").andExpect(status().isOk());
		assertThat(progress.findById(QUESTION)).isEmpty();
		assertThat(lessonProgress.count()).isZero();
	}

	@Test
	void bankDoneReflectsProgress() throws Exception {
		send("/api/questions/" + QUESTION + "/progress", "{\"action\":\"DONE\"}").andExpect(status().isOk());
		item().andExpect(jsonPath("$.sections[0].items[0].bankDone").value(true))
				.andExpect(jsonPath("$.sections[0].items[0].done").value(false));
	}

	@Test
	void noteSavedAndCleared() throws Exception {
		send(ITEM_URL, "{\"done\":true}").andExpect(status().isOk());
		send(ITEM_URL, "{\"note\":\"x\"}").andExpect(status().isOk()).andExpect(jsonPath("$.note").value("x"))
				.andExpect(jsonPath("$.done").value(true));
		send(ITEM_URL, "{\"note\":\"  \"}").andExpect(status().isOk()).andExpect(jsonPath("$.note").doesNotExist())
				.andExpect(jsonPath("$.done").value(true));
	}

	@Test
	void noteTooLong400() throws Exception {
		send(ITEM_URL, "{\"note\":\"" + "a".repeat(2_001) + "\"}").andExpect(status().isBadRequest());
		assertThat(items.count()).isZero();
	}

	@Test
	void unknownTrack404() throws Exception {
		mvc.perform(get("/api/algomaster/nope")).andExpect(status().isNotFound());
		send("/api/algomaster/nope/" + ITEM, "{\"done\":true}").andExpect(status().isNotFound());
		assertThat(items.count()).isZero();
	}

	@Test
	void unknownItem404() throws Exception {
		send("/api/algomaster/dsa/no-such-item", "{\"done\":true}").andExpect(status().isNotFound());
		mvc.perform(post("/api/algomaster/dsa/no-such-item/review")).andExpect(status().isNotFound());
		assertThat(items.count()).isZero();
		assertThat(cards.count()).isZero();
	}

	@Test
	void addToReviewIdempotent() throws Exception {
		String first = mvc.perform(post(ITEM_URL + "/review")).andExpect(status().isOk())
				.andExpect(jsonPath("$.sourceKind").value("ALGOMASTER"))
				.andExpect(jsonPath("$.front").value("Longest Common Prefix"))
				.andExpect(jsonPath("$.back")
						.value(org.hamcrest.Matchers.containsString("https://algomaster.io/practice/dsa/" + ITEM)))
				.andReturn().getResponse().getContentAsString();
		String second = mvc.perform(post(ITEM_URL + "/review")).andExpect(status().isOk()).andReturn().getResponse()
				.getContentAsString();
		String idPattern = "(?s)^\\{\"id\":(\\d+).*";
		assertThat(second.replaceFirst(idPattern, "$1")).isEqualTo(first.replaceFirst(idPattern, "$1"));
		assertThat(cards.count()).isEqualTo(1);
		item().andExpect(jsonPath("$.sections[0].items[0].inReview").value(true));
	}

	@Test
	void noteChangeRefreshesReviewCardBack() throws Exception {
		mvc.perform(post(ITEM_URL + "/review")).andExpect(status().isOk());
		send(ITEM_URL, "{\"note\":\"watch the empty string\"}").andExpect(status().isOk());
		assertThat(cards.findAll()).singleElement().satisfies(c -> assertThat(c.getBack())
				.contains("https://algomaster.io/practice/dsa/" + ITEM).contains("My note: watch the empty string"));

		send(ITEM_URL, "{\"note\":\"  \"}").andExpect(status().isOk());
		assertThat(cards.findAll()).singleElement().satisfies(c -> assertThat(c.getBack()).doesNotContain("My note"));
	}

	@Test
	void noteWithoutReviewCardMakesNoCard() throws Exception {
		send(ITEM_URL, "{\"note\":\"x\"}").andExpect(status().isOk());
		assertThat(cards.count()).isZero();
	}
}
