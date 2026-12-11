package com.companywiseprep.algomaster;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AlgoMasterItemRepository extends JpaRepository<AlgoMasterItem, Long> {

	Optional<AlgoMasterItem> findByTrackAndItemId(String track, String itemId);

	List<AlgoMasterItem> findByTrack(String track);
}
