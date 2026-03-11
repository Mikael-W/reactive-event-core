package reactive.event.core.infrastructure.repository;

import reactive.event.core.domain.model.Incident;
import reactive.event.core.domain.repository.IncidentRepository;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Repository
public class InMemoryIncidentRepository implements IncidentRepository {

    private final List<Incident> store = new CopyOnWriteArrayList<>();

    @Override
    public void save(Incident incident) {
        store.add(incident);
    }

    @Override
    public List<Incident> findAll() {
        return new ArrayList<>(store);
    }

    @Override
    public void reset() {
        store.clear();
    }
}
