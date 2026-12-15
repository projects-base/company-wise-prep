package com.companywiseprep.web;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.companywiseprep.game.GameService;
import com.companywiseprep.game.GameService.MissionView;

/** Stars earned in the Game. */
@RestController
@RequestMapping("/api/game")
public class GameController {

	private final GameService game;

	public GameController(GameService game) {
		this.game = game;
	}

	@GetMapping
	public List<MissionView> results() {
		return game.results();
	}

	public record FinishRequest(int stars) {
	}

	@PutMapping("/{mission}")
	public MissionView finish(@PathVariable String mission, @RequestBody FinishRequest req) {
		return game.finish(mission, req.stars());
	}
}
