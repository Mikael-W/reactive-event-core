package reactive.event.core.domain.repository;

import reactive.event.core.domain.model.ZoneState;

import java.util.List;
import java.util.Optional;

public interface ZoneStateRepository {

    ZoneState getOrCreate(String zoneId);

    void save(ZoneState state);

    Optional<ZoneState> findById(String zoneId);

    List<ZoneState> findAll();

    void reset();
}
