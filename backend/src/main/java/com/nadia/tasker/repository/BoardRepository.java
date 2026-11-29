package com.nadia.tasker.repository;

import com.nadia.tasker.entity.Board;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BoardRepository extends JpaRepository<Board, Long> {

    List<Board> findByOwnerIdOrderByIdAsc(Long ownerId);

    Optional<Board> findByIdAndOwnerId(Long id, Long ownerId);
}
