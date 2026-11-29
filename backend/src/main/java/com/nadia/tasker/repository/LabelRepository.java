package com.nadia.tasker.repository;

import com.nadia.tasker.entity.Label;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LabelRepository extends JpaRepository<Label, Long> {

    List<Label> findByOwnerIdOrderByIdAsc(Long ownerId);

    Optional<Label> findByIdAndOwnerId(Long id, Long ownerId);

    List<Label> findAllByIdInAndOwnerId(Collection<Long> ids, Long ownerId);
}
