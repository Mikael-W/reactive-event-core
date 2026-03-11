package com.adeo.icetrack.domain.repository;

import com.adeo.icetrack.domain.model.Incident;

import java.util.List;

public interface IncidentRepository {

    void save(Incident incident);

    List<Incident> findAll();
}
