package com.companywiseprep.web;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.companywiseprep.algomaster.AlgoMasterService;
import com.companywiseprep.algomaster.AlgoMasterService.ItemView;
import com.companywiseprep.algomaster.AlgoMasterService.TrackInfo;
import com.companywiseprep.algomaster.AlgoMasterService.TrackView;
import com.companywiseprep.notes.CardService.CardView;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;

/** The AlgoMaster lists (DSA, LLD, system design) with Akhil's ticks and notes. */
@RestController
@RequestMapping("/api/algomaster")
public class AlgoMasterController {

	private final AlgoMasterService algoMaster;

	public AlgoMasterController(AlgoMasterService algoMaster) {
		this.algoMaster = algoMaster;
	}

	@GetMapping
	public List<TrackInfo> tracks() {
		return algoMaster.tracks();
	}

	@GetMapping("/{track}")
	public TrackView track(@PathVariable String track) {
		return algoMaster.view(track);
	}

	/**
	 * @param done null leaves the tick as it was
	 * @param note null leaves the note as it was; blank clears it
	 */
	public record ItemRequest(Boolean done, @Size(max = AlgoMasterService.NOTE_MAX) String note) {
	}

	@PutMapping("/{track}/{itemId}")
	public ItemView set(@PathVariable String track, @PathVariable String itemId, @Valid @RequestBody ItemRequest req) {
		return algoMaster.set(track, itemId, req.done(), req.note());
	}

	/** Makes the item's review card; asking again returns the same card. */
	@PostMapping("/{track}/{itemId}/review")
	public CardView addToReview(@PathVariable String track, @PathVariable String itemId) {
		return algoMaster.addToReview(track, itemId);
	}
}
