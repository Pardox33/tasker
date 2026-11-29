package com.nadia.tasker.repository;

import com.nadia.tasker.entity.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @Query("select c from Comment c where c.id = :id and c.task.boardColumn.board.owner.id = :ownerId")
    Optional<Comment> findOwned(@Param("id") Long id, @Param("ownerId") Long ownerId);
}
