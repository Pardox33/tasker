package com.nadia.tasker.service;

import com.nadia.tasker.dto.LabelDtos.LabelRequest;
import com.nadia.tasker.dto.LabelDtos.LabelResponse;
import com.nadia.tasker.entity.Label;
import com.nadia.tasker.entity.Task;
import com.nadia.tasker.exception.ApiException;
import com.nadia.tasker.repository.LabelRepository;
import com.nadia.tasker.repository.TaskRepository;
import com.nadia.tasker.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class LabelService {

    private final LabelRepository labels;
    private final TaskRepository tasks;
    private final UserRepository users;

    public LabelService(LabelRepository labels, TaskRepository tasks, UserRepository users) {
        this.labels = labels;
        this.tasks = tasks;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<LabelResponse> list(Long userId) {
        return labels.findByOwnerIdOrderByIdAsc(userId).stream().map(Mapper::label).toList();
    }

    @Transactional
    public LabelResponse create(Long userId, LabelRequest request) {
        Label label = labels.save(new Label(request.name().trim(), request.color(), users.getReferenceById(userId)));
        return Mapper.label(label);
    }

    /** Deleting a label also removes it from the tasks that use it. */
    @Transactional
    public void delete(Long userId, Long labelId) {
        Label label = labels.findByIdAndOwnerId(labelId, userId)
                .orElseThrow(() -> ApiException.notFound("Label not found"));
        for (Task task : tasks.findByLabelId(labelId)) {
            task.getLabels().removeIf(l -> l.getId().equals(labelId));
        }
        labels.delete(label);
    }
}
