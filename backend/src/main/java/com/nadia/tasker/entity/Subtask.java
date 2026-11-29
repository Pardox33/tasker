package com.nadia.tasker.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Subtask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "content", nullable = false, length = 300)
    private String text;

    private boolean done;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id")
    private Task task;

    protected Subtask() {
    }

    public Subtask(Task task, String text, boolean done) {
        this.task = task;
        this.text = text;
        this.done = done;
    }

    public Long getId() { return id; }
    public String getText() { return text; }
    public boolean isDone() { return done; }
    public Task getTask() { return task; }
}
