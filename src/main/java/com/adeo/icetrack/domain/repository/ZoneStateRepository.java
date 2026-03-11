package com.adeo.icetrack.domain.repository;

import com.adeo.icetrack.domain.model.ZoneState;

import java.util.List;
import java.util.Optional;

public interface ZoneStateRepository {

    ZoneState getOrCreate(String zoneId);

    void save(ZoneState state);

    Optional<ZoneState> findById(String zoneId);

    List<ZoneState> findAll();
}
