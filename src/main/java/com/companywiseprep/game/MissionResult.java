package com.companywiseprep.game;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** The best result of one game mission. Lessons and questions keep their own progress; only play lives here. */
@Entity
@Getter
@Setter
@NoArgsConstructor
public class MissionResult {

	/** Kind and id, e.g. "sim:opening-day", "fix:srp" or "drill:E1". */
	@Id
	@Column(length = 80)
	private String mission;

	private int stars;

	private int plays;

	private Instant playedAt;

	public MissionResult(String mission) {
		this.mission = mission;
	}
}
