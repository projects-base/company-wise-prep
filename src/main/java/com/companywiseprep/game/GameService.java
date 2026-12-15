package com.companywiseprep.game;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Stars earned in the Game, so the phone and the laptop show the same company. The missions themselves live in the UI
 * (frontend/src/game); everything else the game shows is worked out from lesson and question progress.
 */
@Service
public class GameService {

	private static final int MAX_STARS = 3;
	private static final Pattern MISSION = Pattern.compile("(sim|fix|drill):[A-Za-z0-9-]{1,60}");

	private final MissionResultRepository results;
	private final Clock clock;

	public GameService(MissionResultRepository results, Clock clock) {
		this.results = results;
		this.clock = clock;
	}

	public record MissionView(String mission, int stars, int plays) {
	}

	@Transactional(readOnly = true)
	public List<MissionView> results() {
		return results.findAll().stream().sorted(Comparator.comparing(MissionResult::getMission)).map(GameService::view).toList();
	}

	/** Records one play. The best stars are kept, so replaying never loses anything. */
	@Transactional
	public MissionView finish(String mission, int stars) {
		if (!MISSION.matcher(mission).matches()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown mission");
		if (stars < 0 || stars > MAX_STARS) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "stars must be 0 to " + MAX_STARS);
		MissionResult r = results.findById(mission).orElseGet(() -> new MissionResult(mission));
		r.setStars(Math.max(r.getStars(), stars));
		r.setPlays(r.getPlays() + 1);
		r.setPlayedAt(Instant.now(clock));
		return view(results.save(r));
	}

	private static MissionView view(MissionResult r) {
		return new MissionView(r.getMission(), r.getStars(), r.getPlays());
	}
}
