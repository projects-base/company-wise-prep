package com.companywiseprep.game;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:h2:mem:game;DB_CLOSE_DELAY=-1",
		"prep.data-dir=./data"})
@AutoConfigureMockMvc
class GameApiTest {

	@Autowired
	MockMvc mvc;

	@Autowired
	MissionResultRepository results;

	@BeforeEach
	void clean() {
		results.deleteAll();
	}

	private ResultActions finish(String mission, int stars) throws Exception {
		return mvc.perform(put("/api/game/" + mission).contentType(MediaType.APPLICATION_JSON).content("{\"stars\":" + stars + "}"));
	}

	@Test
	void startsWithNoMissions() throws Exception {
		mvc.perform(get("/api/game")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
	}

	@Test
	void finishingAMissionIsSaved() throws Exception {
		finish("sim:opening-day", 2).andExpect(status().isOk()).andExpect(jsonPath("$.stars").value(2));
		mvc.perform(get("/api/game")).andExpect(jsonPath("$[0].mission").value("sim:opening-day"))
				.andExpect(jsonPath("$[0].stars").value(2)).andExpect(jsonPath("$[0].plays").value(1));
	}

	@Test
	void aWorseReplayKeepsTheBestStars() throws Exception {
		finish("fix:srp", 3);
		finish("fix:srp", 1).andExpect(jsonPath("$.stars").value(3)).andExpect(jsonPath("$.plays").value(2));
	}

	@Test
	void aLessonDrillUsesTheLessonId() throws Exception {
		finish("drill:S7B", 1).andExpect(status().isOk());
	}

	@Test
	void unknownKindsAndBadStarsAreRejected() throws Exception {
		finish("cheat:everything", 3).andExpect(status().isBadRequest());
		finish("sim:", 1).andExpect(status().isBadRequest());
		finish("sim:opening-day", 4).andExpect(status().isBadRequest());
		finish("sim:opening-day", -1).andExpect(status().isBadRequest());
		mvc.perform(get("/api/game")).andExpect(jsonPath("$.length()").value(0));
	}

	@Test
	void theAcademyListsHowManyQuizzesEachLessonHas() throws Exception {
		mvc.perform(get("/api/academy/modules/E1")).andExpect(jsonPath("$.module.quizzes").value(4));
	}
}
