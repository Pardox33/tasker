package com.nadia.tasker.repository;

import com.nadia.tasker.entity.BoardColumn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ColumnRepository extends JpaRepository<BoardColumn, Long> {

    /** A column, only if its board belongs to the user. */
    @Query("select c from BoardColumn c where c.id = :id and c.board.owner.id = :ownerId")
    Optional<BoardColumn> findOwned(@Param("id") Long id, @Param("ownerId") Long ownerId);
}
