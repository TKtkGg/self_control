package com.tktkgg.selfcontrol.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.Base64;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.tktkgg.selfcontrol.entity.Profile;
import com.tktkgg.selfcontrol.entity.Schedule;
import com.tktkgg.selfcontrol.entity.Setting;
import com.tktkgg.selfcontrol.entity.Task;
import com.tktkgg.selfcontrol.entity.User;
import com.tktkgg.selfcontrol.repository.ProfileRepository;
import com.tktkgg.selfcontrol.repository.ScheduleRepository;
import com.tktkgg.selfcontrol.repository.SettingRepository;
import com.tktkgg.selfcontrol.repository.TaskRepository;
import com.tktkgg.selfcontrol.repository.UserRepository;

import jakarta.servlet.http.Cookie;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional
class AuthenticationAuthorizationIntegrationTest {
    private static final String PASSWORD = "correct-password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProfileRepository profileRepository;

    @Autowired
    private SettingRepository settingRepository;

    @Autowired
    private ScheduleRepository scheduleRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void unauthenticatedUserReceives401FromProtectedApi() throws Exception {
        mockMvc.perform(get("/api/profile"))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(
                MediaType.valueOf("application/problem+json")
            ))
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
            .andExpect(jsonPath("$.instance").value("/api/profile"));
    }

    @Test
    void authenticatedUserCanReadOwnPrivateProfile() throws Exception {
        User user = createUser();
        createProfileAndSetting(user, false);
        Cookie sessionCookie = loginAs(user);

        mockMvc.perform(
            get("/api/profile")
                .cookie(sessionCookie)
        )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(user.getId().toString()))
            .andExpect(jsonPath("$.username").value(user.getUsername()));
    }

    @Test
    void successfulLoginRotatesSessionId() throws Exception {
        User user = createUser();

        MvcResult anonymousResult = mockMvc.perform(get("/api/auth/csrf"))
            .andExpect(status().isOk())
            .andReturn();
        
        Cookie anonymousCookie = 
            anonymousResult.getResponse().getCookie("SESSION");

        assertNotNull(anonymousCookie);

        MvcResult loginResult = mockMvc.perform(
            post("/api/auth/login")
                .cookie(anonymousCookie)
                .with(csrf())
                .with(remoteAddress())
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginJson(user.getEmail(), PASSWORD))
        )
            .andExpect(status().isOk())
            .andReturn();

        Cookie authenticatedCookie = loginResult.getResponse().getCookie("SESSION");

        assertNotNull(authenticatedCookie);
        assertNotNull(
            anonymousCookie.getValue(),
            authenticatedCookie.getValue()
        );
    }

    @Test
    void csrfTokenIsRequiredForProfileMutation() throws Exception {
        User user = createUser();
        createProfileAndSetting(user, true);
        Cookie sessionCookie = loginAs(user);

        mockMvc.perform(
            patch("/api/profile")
                .cookie(sessionCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateProfileJson("updated-user"))
        )
            .andExpect(status().isForbidden())
            .andExpect(content().contentTypeCompatibleWith(
                MediaType.valueOf("application/problem+json")
            ))
            .andExpect(jsonPath("$.code").value("FORBIDDEN"))
            .andExpect(jsonPath("$.instance").value("/api/profile"));
    }

    @Test
    void anotherUserCannotReadPrivateProfileOrSchedule() throws Exception {
        User owner = createUser();
        createProfileAndSetting(owner, false);
        createSchedule(owner);

        User viewer = createUser();
        createProfileAndSetting(viewer, true);
        Cookie viewerSessionCookie = loginAs(viewer);

        mockMvc.perform(
            get("/api/users/{userId}/profile", owner.getId())
                .cookie(viewerSessionCookie)
        )
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("USER_FORBIDDEN"));

        mockMvc.perform(
            get("/api/users/{userId}/schedule", owner.getId())
                .cookie(viewerSessionCookie)
        )
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("USER_FORBIDDEN"));
    }

    @Test
    void anotherUserCannotUpdateOrDeleteTask() throws Exception {
        User owner = createUser();
        Task task = createTask(owner);

        User attacker = createUser();
        Cookie attackerSessionCookie = loginAs(attacker);

        mockMvc.perform(
            patch("/api/tasks/{taskId}", task.getId())
                .cookie(attackerSessionCookie)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateTaskJson("changed-by-attacker", task.getVersion()))
        )
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("TASK_ACCESS_DENIED"));

        mockMvc.perform(
            delete("/api/tasks/{taskId}", task.getId())
                .cookie(attackerSessionCookie)
                .with(csrf())
        )
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("TASK_ACCESS_DENIED"));

        assertTrue(taskRepository.findById(task.getId()).isPresent());
        assertEquals("Original task", taskRepository.findById(task.getId()).orElseThrow().getName());
    }

    @Test
    void authenticatedUserCanUpdateOwnTask() throws Exception {
        User owner = createUser();
        Task task = createTask(owner);
        Cookie ownerSessionCookie = loginAs(owner);

        mockMvc.perform(
            patch("/api/tasks/{taskId}", task.getId())
                .cookie(ownerSessionCookie)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateTaskJson("updated-task", task.getVersion()))
        )
            .andExpect(status().isOk());

        Task updatedTask = taskRepository.findById(task.getId()).orElseThrow();
        assertEquals("updated-task", updatedTask.getName());
        assertEquals(LocalTime.of(10, 0), updatedTask.getStartTime());
        assertEquals(LocalTime.of(11, 0), updatedTask.getEndTime());
    }

    @Test
    void logoutInvalidatesSessionAndProtectedApiReturns401() throws Exception {
        User user = createUser();
        createProfileAndSetting(user, true);
        Cookie sessionCookie = loginAs(user);

        mockMvc.perform(
            post("/api/auth/logout")
                .cookie(sessionCookie)
                .with(csrf())
        )
            .andExpect(status().isOk());

        mockMvc.perform(
            get("/api/profile")
                .cookie(sessionCookie)
        )
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void profileUpdateRejectsRequestBodyOverThreeMiB() throws Exception {
        User user = createUser();
        Cookie sessionCookie = loginAs(user);

        int maxRequestBytes = 3 * 1024 * 1024;
        byte[] oversizedBody = new byte[maxRequestBytes + 1];

        mockMvc.perform(
            patch("/api/profile")
                .servletPath("/api/profile")
                .cookie(sessionCookie)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(oversizedBody)
        )
            .andExpect(status().is(413))
            .andExpect(content().contentTypeCompatibleWith(
                MediaType.valueOf("application/problem+json")
            ))
            .andExpect(jsonPath("$.code").value("REQUEST_BODY_TOO_LARGE"))
            .andExpect(jsonPath("$.instance").value("/api/profile"));
    }

    @Test
    void profileUpdateWithinBodyLimitIsPassedToController() throws Exception {
        User user = createUser();
        createProfileAndSetting(user, true);
        Cookie sessionCookie = loginAs(user);

        Long expectedUserVersion = userRepository.findById(user.getId())
            .orElseThrow()
            .getVersion();
        Long expectedProfileVersion = profileRepository.findByUserId(user.getId())
            .orElseThrow()
            .getVersion();

        String requestBody = "{\"username\":\"updated-user\""
            + ",\"icon\":null"
            + ",\"selfIntroduce\":\"Updated profile\""
            + ",\"expectedUserVersion\":" + expectedUserVersion
            + ",\"expectedProfileVersion\":" + expectedProfileVersion
            + "}";

        mockMvc.perform(
            patch("/api/profile")
                .servletPath("/api/profile")
                .cookie(sessionCookie)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(requestBody)
        )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value("updated-user"))
            .andExpect(jsonPath("$.selfIntroduce").value("Updated profile"));
    }

    @Test
    void profileUpdateRejectsIconOverTwoMiB() throws Exception {
        User user = createUser();
        createProfileAndSetting(user, true);
        Cookie sessionCookie = loginAs(user);

        Long expectedUserVersion = userRepository.findById(user.getId())
            .orElseThrow()
            .getVersion();
        Long expectedProfileVersion = profileRepository.findByUserId(user.getId())
            .orElseThrow()
            .getVersion();

        byte[] oversizedIcon = new byte[2 * 1024 * 1024 + 1];
        String iconBase64 = Base64.getEncoder().encodeToString(oversizedIcon);

        String requestBody = "{\"username\":\"updated-user\""
            + ",\"icon\":\"" + iconBase64 + "\""
            + ",\"selfIntroduce\":\"Updated profile\""
            + ",\"expectedUserVersion\":" + expectedUserVersion
            + ",\"expectedProfileVersion\":" + expectedProfileVersion
            + "}";

        mockMvc.perform(
            patch("/api/profile")
                .servletPath("/api/profile")
                .cookie(sessionCookie)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(requestBody)
        )
            .andExpect(status().isBadRequest())
            .andExpect(content().contentTypeCompatibleWith(
                MediaType.valueOf("application/problem+json")
            ))
            .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
            .andExpect(jsonPath("$.errors[0].field").value("icon"));
    }

    private User createUser() {
        User user = new User();
        user.setUsername("auth-test-user");
        user.setEmail(uniqueEmail());
        user.setPasswordHash(passwordEncoder.encode(PASSWORD));
        return userRepository.saveAndFlush(user);
    }

    private void createProfileAndSetting(User user, boolean isPublic) {
        Profile profile = new Profile();
        profile.setUser(user);
        profile.setIcon(null);
        profile.setSelfIntroduce("Test profile");
        profileRepository.saveAndFlush(profile);

        Setting setting = new Setting();
        setting.setUser(user);
        setting.setIsPublic(isPublic);
        setting.setIsAuthorizeNotification(true);
        settingRepository.saveAndFlush(setting);
    }

    private Schedule createSchedule(User user) {
        Schedule schedule = new Schedule();
        schedule.setUser(user);
        schedule.setDayOfWeek(DayOfWeek.MONDAY);
        schedule.setTitle("Monday schedule");
        return scheduleRepository.saveAndFlush(schedule);
    }

    private Task createTask(User user) {
        Schedule schedule = createSchedule(user);

        Task task = new Task();
        task.setSchedule(schedule);
        task.setStartTime(LocalTime.of(9, 0));
        task.setEndTime(LocalTime.of(10, 0));
        task.setName("Original task");
        return taskRepository.saveAndFlush(task);
    }

    private Cookie loginAs(User user) throws Exception {
        MvcResult result = mockMvc.perform(
            post("/api/auth/login")
                .with(csrf())
                .with(remoteAddress())
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginJson(user.getEmail(), PASSWORD))
        )
            .andExpect(status().isOk())
            .andReturn();

        Cookie sessionCookie = result.getResponse().getCookie("SESSION");

        assertNotNull(sessionCookie, "ログイン応答にSESSION Cookieがありません");
        return sessionCookie;
    }

    private String loginJson(String email, String password) {
        return "{\"email\":\"" + email
            + "\",\"password\":\"" + password + "\"}";
    }

    private String updateProfileJson(String username) {
        return "{\"username\":\"" + username
            + "\",\"icon\":null,\"selfIntroduce\":\"Updated profile\"}";
    }

    private String updateTaskJson(String name, Long expectedVersion) {
        return "{\"startHour\":10,\"startMinute\":0"
            + ",\"endHour\":11,\"endMinute\":0"
            + ",\"name\":\"" + name + "\""
            + ",\"expectedVersion\":" + expectedVersion + "}";
    }

    private RequestPostProcessor remoteAddress() {
        return request -> {
            request.setRemoteAddr("auth-test-ip-" + UUID.randomUUID());
            return request;
        };
    }

    private String uniqueEmail() {
        return "auth-test-" + UUID.randomUUID() + "@example.com";
    }
}
