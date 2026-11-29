package com.nadia.tasker.repository;

import com.nadia.tasker.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long> {

    /** A task, only if its board belongs to the user. */
    @Query("select t from Task t where t.id = :id and t.boardColumn.board.owner.id = :ownerId")
    Optional<Task> findOwned(@Param("id") Long id, @Param("ownerId") Long ownerId);

    @Query("select t from Task t join t.labels l where l.id = :labelId")
    List<Task> findByLabelId(@Param("labelId") Long labelId);
}
