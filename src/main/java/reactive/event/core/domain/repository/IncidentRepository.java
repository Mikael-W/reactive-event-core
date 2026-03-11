package reactive.event.core.domain.repository;

import reactive.event.core.domain.model.Incident;

import java.util.List;

public interface IncidentRepository {

    void save(Incident incident);

    List<Incident> findAll();

    void reset();
}
