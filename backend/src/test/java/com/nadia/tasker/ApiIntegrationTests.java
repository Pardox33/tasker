package com.nadia.tasker;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Tests of the REST API through the whole stack (security, controllers, services, H2 database in memory). */
@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTests {

    @Autowired
    private MockMvc mvc;

    /** Creates a new account and returns its JWT. */
    private String register() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@test.com";
        String json = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Test User\",\"email\":\"" + email + "\",\"password\":\"secret123\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.token");
    }

    /** Creates a board for the given token and returns its id. */
    private int createBoard(String token, String name) throws Exception {
        String json = mvc.perform(post("/api/boards")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + name + "\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    @Test
    void healthIsPublicAndShowsTheVersion() throws Exception {
        mvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.version").exists());
    }

    @Test
    void protectedRouteWithoutTokenIsRefused() throws Exception {
        mvc.perform(get("/api/boards")).andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordIsRefused() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@test.com";
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Test User\",\"email\":\"" + email + "\",\"password\":\"secret123\"}"))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void registerWithAnEmailAlreadyUsedGivesConflict() throws Exception {
        String email = "user-" + UUID.randomUUID() + "@test.com";
        String body = "{\"name\":\"Test User\",\"email\":\"" + email + "\",\"password\":\"secret123\"}";
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isConflict());
    }

    @Test
    void createdBoardAppearsInTheList() throws Exception {
        String token = register();
        createBoard(token, "Projet integration");

        mvc.perform(get("/api/boards").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Projet integration"))
                .andExpect(jsonPath("$[0].columnCount").value(0));
    }

    @Test
    void taskWithoutTitleIsRefused() throws Exception {
        String token = register();
        int boardId = createBoard(token, "Board");
        String columnJson = mvc.perform(post("/api/boards/" + boardId + "/columns")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"To do\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        int columnId = JsonPath.read(columnJson, "$.id");

        mvc.perform(post("/api/columns/" + columnId + "/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"\",\"priority\":\"High\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void aUserCannotSeeOrDeleteTheBoardOfAnotherUser() throws Exception {
        String owner = register();
        String intruder = register();
        int boardId = createBoard(owner, "Private board");

        mvc.perform(get("/api/boards/" + boardId).header("Authorization", "Bearer " + intruder))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/boards/" + boardId).header("Authorization", "Bearer " + intruder))
                .andExpect(status().isNotFound());

        // the owner still sees it
        mvc.perform(get("/api/boards/" + boardId).header("Authorization", "Bearer " + owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Private board"));
    }
}
