package com.adeo.icetrack.infrastructure.repository;

import com.adeo.icetrack.domain.model.Incident;
import com.adeo.icetrack.domain.repository.IncidentRepository;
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
}
