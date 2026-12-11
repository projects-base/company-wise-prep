package com.companywiseprep.algomaster;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * What Akhil has done with one AlgoMaster list item: a tick and a note. Keyed by track and item id from data/algomaster, not
 * by a foreign key, so reloading the lists never touches it. A tick here is its own record; it never marks a bank question
 * or an Academy lesson done.
 */
@Entity
@Table(name = "algomaster_item", uniqueConstraints = @UniqueConstraint(columnNames = {"track", "itemId"}))
@Getter
@Setter
@NoArgsConstructor
public class AlgoMasterItem {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(length = 20)
	private String track;

	@Column(length = 120)
	private String itemId;

	private boolean done;

	@Column(length = AlgoMasterService.NOTE_MAX)
	private String note;

	private Instant updatedAt;
}
