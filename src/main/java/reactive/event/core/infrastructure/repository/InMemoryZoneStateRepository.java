package reactive.event.core.infrastructure.repository;

import reactive.event.core.domain.model.ZoneState;
import reactive.event.core.domain.repository.ZoneStateRepository;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Repository
public class InMemoryZoneStateRepository implements ZoneStateRepository {

    private final Map<String, ZoneState> store = new ConcurrentHashMap<>();

    @Override
    public ZoneState getOrCreate(String zoneId) {
        return store.computeIfAbsent(zoneId, ZoneState::new);
    }

    @Override
    public void save(ZoneState state) {
        store.put(state.getZoneId(), state);
    }

    @Override
    public Optional<ZoneState> findById(String zoneId) {
        return Optional.ofNullable(store.get(zoneId));
    }

    @Override
    public List<ZoneState> findAll() {
        return new ArrayList<>(store.values());
    }

    @Override
    public void reset() {
        store.clear();
    }
}
