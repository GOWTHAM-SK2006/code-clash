package com.codeclash;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.result.MockMvcResultMatchers;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class CodeClashApplicationTests {

    @org.springframework.beans.factory.annotation.Autowired
    private MockMvc mockMvc;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.service.FriendService friendService;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.repository.UserRepository userRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.repository.FriendRequestRepository friendRequestRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.service.CoinService coinService;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.service.DirectMessageService directMessageService;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.service.AuthService authService;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.service.UserService userServiceForProfile;

    @Test
    void contextLoads() {
        // Verifies complete Spring Boot context, JPA repositories, and beans initialize successfully
    }

    @Test
    void testFriendOverviewWithRequests() {
        com.codeclash.entity.User u1 = userRepository.save(com.codeclash.entity.User.builder()
                .username("test_u1")
                .email("u1@test.com")
                .password("pass123")
                .coins(0)
                .build());
        com.codeclash.entity.User u2 = userRepository.save(com.codeclash.entity.User.builder()
                .username("test_u2")
                .email("u2@test.com")
                .password("pass123")
                .coins(0)
                .build());

        com.codeclash.entity.FriendRequest req = friendRequestRepository.save(com.codeclash.entity.FriendRequest.builder()
                .requester(u1)
                .receiver(u2)
                .status(com.codeclash.entity.FriendRequestStatus.PENDING)
                .build());

        com.codeclash.dto.FriendOverviewDto overview = friendService.getOverview("test_u1");
        org.junit.jupiter.api.Assertions.assertNotNull(overview);
        org.junit.jupiter.api.Assertions.assertEquals(1, overview.getSentRequests().size());
        org.junit.jupiter.api.Assertions.assertEquals(0, overview.getFriends().size());
    }

    @Test
    void testFriendOverviewEmptyState() {
        com.codeclash.entity.User solo = userRepository.save(com.codeclash.entity.User.builder()
                .username("solo_user")
                .email("solo@test.com")
                .password("pass123")
                .coins(100)
                .build());

        com.codeclash.dto.FriendOverviewDto overview = friendService.getOverview("solo_user");
        org.junit.jupiter.api.Assertions.assertNotNull(overview);
        org.junit.jupiter.api.Assertions.assertNotNull(overview.getFriends());
        org.junit.jupiter.api.Assertions.assertNotNull(overview.getReceivedRequests());
        org.junit.jupiter.api.Assertions.assertNotNull(overview.getSentRequests());
        org.junit.jupiter.api.Assertions.assertEquals(0, overview.getFriends().size());
        org.junit.jupiter.api.Assertions.assertEquals(0, overview.getReceivedRequests().size());
        org.junit.jupiter.api.Assertions.assertEquals(0, overview.getSentRequests().size());
    }

    @Test
    void testAcceptAndRemoveFriend() {
        com.codeclash.entity.User alice = userRepository.save(com.codeclash.entity.User.builder()
                .username("alice")
                .email("alice@test.com")
                .password("pass123")
                .coins(50)
                .build());
        com.codeclash.entity.User bob = userRepository.save(com.codeclash.entity.User.builder()
                .username("bob")
                .email("bob@test.com")
                .password("pass123")
                .coins(50)
                .build());

        com.codeclash.dto.FriendRequestDto sent = friendService.sendRequest("alice", bob.getId());
        org.junit.jupiter.api.Assertions.assertNotNull(sent);

        // Bob accepts
        com.codeclash.dto.FriendRequestDto accepted = friendService.acceptRequest("bob", sent.getRequestId());
        org.junit.jupiter.api.Assertions.assertEquals("ACCEPTED", accepted.getStatus());

        // Verify overview for both
        com.codeclash.dto.FriendOverviewDto aliceOverview = friendService.getOverview("alice");
        org.junit.jupiter.api.Assertions.assertEquals(1, aliceOverview.getFriends().size());

        com.codeclash.dto.FriendOverviewDto bobOverview = friendService.getOverview("bob");
        org.junit.jupiter.api.Assertions.assertEquals(1, bobOverview.getFriends().size());

        // Alice removes Bob
        friendService.removeFriend("alice", bob.getId());

        com.codeclash.dto.FriendOverviewDto aliceAfter = friendService.getOverview("alice");
        org.junit.jupiter.api.Assertions.assertEquals(0, aliceAfter.getFriends().size());
    }

    @Test
    void testRejectFriendRequest() {
        com.codeclash.entity.User charlie = userRepository.save(com.codeclash.entity.User.builder()
                .username("charlie")
                .email("charlie@test.com")
                .password("pass123")
                .coins(0)
                .build());
        com.codeclash.entity.User dave = userRepository.save(com.codeclash.entity.User.builder()
                .username("dave")
                .email("dave@test.com")
                .password("pass123")
                .coins(0)
                .build());

        com.codeclash.dto.FriendRequestDto sent = friendService.sendRequest("charlie", dave.getId());
        org.junit.jupiter.api.Assertions.assertNotNull(sent);

        // Dave rejects
        friendService.rejectRequest("dave", sent.getRequestId());

        com.codeclash.dto.FriendOverviewDto daveOverview = friendService.getOverview("dave");
        org.junit.jupiter.api.Assertions.assertEquals(0, daveOverview.getReceivedRequests().size());
    }

    @Test
    void testCancelFriendRequest() {
        com.codeclash.entity.User eve = userRepository.save(com.codeclash.entity.User.builder()
                .username("eve")
                .email("eve@test.com")
                .password("pass123")
                .coins(0)
                .build());
        com.codeclash.entity.User frank = userRepository.save(com.codeclash.entity.User.builder()
                .username("frank")
                .email("frank@test.com")
                .password("pass123")
                .coins(0)
                .build());

        com.codeclash.dto.FriendRequestDto sent = friendService.sendRequest("eve", frank.getId());

        // Eve cancels her own request
        friendService.cancelRequest("eve", sent.getRequestId());

        com.codeclash.dto.FriendOverviewDto eveOverview = friendService.getOverview("eve");
        org.junit.jupiter.api.Assertions.assertEquals(0, eveOverview.getSentRequests().size());
    }

    @Test
    void testDuplicateFriendRequestPrevention() {
        com.codeclash.entity.User user1 = userRepository.save(com.codeclash.entity.User.builder()
                .username("dup1")
                .email("dup1@test.com")
                .password("pass123")
                .coins(0)
                .build());
        com.codeclash.entity.User user2 = userRepository.save(com.codeclash.entity.User.builder()
                .username("dup2")
                .email("dup2@test.com")
                .password("pass123")
                .coins(0)
                .build());

        friendService.sendRequest("dup1", user2.getId());

        // Sending again should throw exception
        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class, () -> {
            friendService.sendRequest("dup1", user2.getId());
        });
    }

    @Test
    void testCoinServiceTransactions() throws Exception {
        com.codeclash.entity.User coinUser = userRepository.save(com.codeclash.entity.User.builder()
                .username("coin_user")
                .email("coin@test.com")
                .password("pass123")
                .coins(10)
                .build());

        coinService.awardCoins(coinUser, 40, "Bonus Coins");
        org.junit.jupiter.api.Assertions.assertEquals(50, coinService.getBalance("coin_user"));

        coinService.spendCoins(coinUser, 20, "Spent Coins");
        org.junit.jupiter.api.Assertions.assertEquals(30, coinService.getBalance("coin_user"));

        var history = coinService.getHistory("coin_user");
        org.junit.jupiter.api.Assertions.assertEquals(2, history.size());
        
        // Verify Jackson ignores user field during JSON serialization
        com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        mapper.findAndRegisterModules();
        String json = mapper.writeValueAsString(history);
        org.junit.jupiter.api.Assertions.assertFalse(json.contains("\"user\":"));
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.service.UserService userService;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.repository.BattleRepository battleRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.repository.BattleParticipantRepository battleParticipantRepository;

    @org.springframework.beans.factory.annotation.Autowired
    private com.codeclash.repository.ProblemRepository problemRepository;

    @Test
    void testDashboardEnhancedStatsAndProgression() {
        com.codeclash.entity.User player = userRepository.save(com.codeclash.entity.User.builder()
                .username("dash_gamer")
                .displayName("Gamer One")
                .email("gamer@test.com")
                .password("pass123")
                .coins(45)
                .problemsSolved(2)
                .build());

        com.codeclash.entity.User rival = userRepository.save(com.codeclash.entity.User.builder()
                .username("dash_rival")
                .displayName("Rival X")
                .email("rival@test.com")
                .password("pass123")
                .coins(20)
                .problemsSolved(0)
                .build());

        com.codeclash.entity.Problem problem = problemRepository.findAll().stream().findFirst().orElseGet(() ->
                problemRepository.save(com.codeclash.entity.Problem.builder()
                        .title("Test Duel Problem")
                        .description("Test Problem Desc")
                        .difficulty("Easy")
                        .points(15)
                        .build()));

        com.codeclash.entity.Battle battle = battleRepository.save(com.codeclash.entity.Battle.builder()
                .problem(problem)
                .status("COMPLETED")
                .mode("1v1")
                .winnerId(player.getId())
                .startedAt(java.time.LocalDateTime.now())
                .endedAt(java.time.LocalDateTime.now().plusMinutes(5))
                .build());

        battleParticipantRepository.save(com.codeclash.entity.BattleParticipant.builder()
                .battle(battle)
                .user(player)
                .isCorrect(true)
                .build());

        battleParticipantRepository.save(com.codeclash.entity.BattleParticipant.builder()
                .battle(battle)
                .user(rival)
                .isCorrect(false)
                .build());

        com.codeclash.dto.DashboardDto dash = userService.getDashboard("dash_gamer");

        org.junit.jupiter.api.Assertions.assertNotNull(dash);
        org.junit.jupiter.api.Assertions.assertEquals("dash_gamer", dash.getUsername());
        org.junit.jupiter.api.Assertions.assertEquals(45, dash.getTotalCoins());
        org.junit.jupiter.api.Assertions.assertEquals(2, dash.getProblemsSolved());
        org.junit.jupiter.api.Assertions.assertEquals(1L, dash.getTotalBattles());
        org.junit.jupiter.api.Assertions.assertEquals(1L, dash.getWins());
        org.junit.jupiter.api.Assertions.assertEquals(0L, dash.getLosses());
        org.junit.jupiter.api.Assertions.assertEquals(100, dash.getWinRate());
        // 2 problems solved = 200 XP + 1 win = 50 XP -> 250 XP
        org.junit.jupiter.api.Assertions.assertEquals(250, dash.getTotalXp());
        org.junit.jupiter.api.Assertions.assertEquals(2, dash.getLevel());
        org.junit.jupiter.api.Assertions.assertEquals(0, dash.getCurrentLevelXp());
        org.junit.jupiter.api.Assertions.assertEquals(0, dash.getXpProgressPercent());
        org.junit.jupiter.api.Assertions.assertFalse(dash.getRecentBattles().isEmpty());
        org.junit.jupiter.api.Assertions.assertEquals("WON", dash.getRecentBattles().get(0).getResult());
        org.junit.jupiter.api.Assertions.assertEquals("Rival X", dash.getRecentBattles().get(0).getOpponentName());
    }

    @Test
    void testSpaRoutesAndApiSecurity() throws Exception {
        mockMvc.perform(MockMvcRequestBuilders.get("/"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.forwardedUrl("/index.html"));

        mockMvc.perform(MockMvcRequestBuilders.get("/dashboard"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.forwardedUrl("/index.html"));

        mockMvc.perform(MockMvcRequestBuilders.get("/dashboard.html"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.forwardedUrl("/index.html"));

        mockMvc.perform(MockMvcRequestBuilders.get("/index.html"))
                .andExpect(MockMvcResultMatchers.status().isOk());

        mockMvc.perform(MockMvcRequestBuilders.get("/api/users/dashboard"))
                .andExpect(MockMvcResultMatchers.status().isForbidden());
    }

    @Test
    void testPublicVsProtectedAccess() throws Exception {
        // Public SPA and public APIs work without authentication
        mockMvc.perform(MockMvcRequestBuilders.get("/about"))
                .andExpect(MockMvcResultMatchers.status().isOk())
                .andExpect(MockMvcResultMatchers.forwardedUrl("/index.html"));

        mockMvc.perform(MockMvcRequestBuilders.get("/api/leaderboard"))
                .andExpect(MockMvcResultMatchers.status().isOk());

        mockMvc.perform(MockMvcRequestBuilders.get("/api/events"))
                .andExpect(MockMvcResultMatchers.status().isOk());

        mockMvc.perform(MockMvcRequestBuilders.get("/images/1v1-battle.png"))
                .andExpect(MockMvcResultMatchers.status().isOk());

        mockMvc.perform(MockMvcRequestBuilders.get("/images/2v2-team.png"))
                .andExpect(MockMvcResultMatchers.status().isOk());

        // Private endpoints remain strictly protected
        mockMvc.perform(MockMvcRequestBuilders.post("/api/events/1/bid"))
                .andExpect(MockMvcResultMatchers.status().isForbidden());

        mockMvc.perform(MockMvcRequestBuilders.get("/api/friends/overview"))
                .andExpect(MockMvcResultMatchers.status().isForbidden());

        mockMvc.perform(MockMvcRequestBuilders.get("/api/messages/1"))
                .andExpect(MockMvcResultMatchers.status().isForbidden());
    }

    @Test
    void testDirectMessagesBetweenFriendsAndAuthorization() {
        com.codeclash.entity.User alice = userRepository.save(com.codeclash.entity.User.builder()
                .username("chat_alice")
                .email("chat_alice@test.com")
                .password("pass123")
                .displayName("Alice")
                .coins(0)
                .build());
        com.codeclash.entity.User bob = userRepository.save(com.codeclash.entity.User.builder()
                .username("chat_bob")
                .email("chat_bob@test.com")
                .password("pass123")
                .displayName("Bob")
                .coins(0)
                .build());
        com.codeclash.entity.User stranger = userRepository.save(com.codeclash.entity.User.builder()
                .username("chat_stranger")
                .email("chat_stranger@test.com")
                .password("pass123")
                .displayName("Stranger")
                .coins(0)
                .build());

        friendRequestRepository.save(com.codeclash.entity.FriendRequest.builder()
                .requester(alice)
                .receiver(bob)
                .status(com.codeclash.entity.FriendRequestStatus.ACCEPTED)
                .build());

        com.codeclash.dto.DirectMessageDto sent = directMessageService.sendMessage("chat_alice", bob.getId(), "Hey Bob, ready for 2v2?");
        org.junit.jupiter.api.Assertions.assertNotNull(sent.getId());
        org.junit.jupiter.api.Assertions.assertEquals("Hey Bob, ready for 2v2?", sent.getContent());
        org.junit.jupiter.api.Assertions.assertEquals(alice.getId(), sent.getSenderId());
        org.junit.jupiter.api.Assertions.assertEquals(bob.getId(), sent.getReceiverId());

        directMessageService.sendMessage("chat_bob", alice.getId(), "Let's go!");

        java.util.List<com.codeclash.dto.DirectMessageDto> aliceView = directMessageService.getConversation("chat_alice", bob.getId());
        java.util.List<com.codeclash.dto.DirectMessageDto> bobView = directMessageService.getConversation("chat_bob", alice.getId());
        org.junit.jupiter.api.Assertions.assertEquals(2, aliceView.size());
        org.junit.jupiter.api.Assertions.assertEquals(2, bobView.size());
        org.junit.jupiter.api.Assertions.assertEquals("Hey Bob, ready for 2v2?", bobView.get(0).getContent());
        org.junit.jupiter.api.Assertions.assertEquals("Let's go!", aliceView.get(1).getContent());

        org.junit.jupiter.api.Assertions.assertThrows(SecurityException.class, () ->
                directMessageService.getConversation("chat_stranger", alice.getId()));
        org.junit.jupiter.api.Assertions.assertThrows(SecurityException.class, () ->
                directMessageService.sendMessage("chat_stranger", alice.getId(), "Blocked"));
    }

    @Test
    void testConversationSummariesUnreadCountAndSorting() {
        com.codeclash.entity.User me = userRepository.save(com.codeclash.entity.User.builder()
                .username("conv_me")
                .email("conv_me@test.com")
                .password("pass123")
                .displayName("Me")
                .coins(0)
                .build());
        com.codeclash.entity.User friend1 = userRepository.save(com.codeclash.entity.User.builder()
                .username("conv_f1")
                .email("conv_f1@test.com")
                .password("pass123")
                .displayName("Friend One")
                .coins(0)
                .build());
        com.codeclash.entity.User friend2 = userRepository.save(com.codeclash.entity.User.builder()
                .username("conv_f2")
                .email("conv_f2@test.com")
                .password("pass123")
                .displayName("Friend Two")
                .coins(0)
                .build());

        friendRequestRepository.save(com.codeclash.entity.FriendRequest.builder()
                .requester(me)
                .receiver(friend1)
                .status(com.codeclash.entity.FriendRequestStatus.ACCEPTED)
                .build());
        friendRequestRepository.save(com.codeclash.entity.FriendRequest.builder()
                .requester(friend2)
                .receiver(me)
                .status(com.codeclash.entity.FriendRequestStatus.ACCEPTED)
                .build());

        directMessageService.sendMessage("conv_f1", me.getId(), "First message");
        directMessageService.sendMessage("conv_f2", me.getId(), "Latest message");
        directMessageService.sendMessage("conv_f2", me.getId(), "Second from f2");

        java.util.List<com.codeclash.dto.ConversationSummaryDto> summaries = directMessageService.getConversations("conv_me");
        org.junit.jupiter.api.Assertions.assertEquals(2, summaries.size());
        // Most recent message first (friend2)
        org.junit.jupiter.api.Assertions.assertEquals(friend2.getId(), summaries.get(0).getFriendId());
        org.junit.jupiter.api.Assertions.assertEquals(2L, summaries.get(0).getUnreadCount());
        org.junit.jupiter.api.Assertions.assertEquals("Second from f2", summaries.get(0).getLastMessage());
        org.junit.jupiter.api.Assertions.assertEquals(1L, summaries.get(1).getUnreadCount());

        // Reading friend2 conversation clears unread count
        directMessageService.getConversation("conv_me", friend2.getId());
        java.util.List<com.codeclash.dto.ConversationSummaryDto> afterRead = directMessageService.getConversations("conv_me");
        org.junit.jupiter.api.Assertions.assertEquals(0L, afterRead.get(0).getUnreadCount());
        org.junit.jupiter.api.Assertions.assertEquals(1L, afterRead.get(1).getUnreadCount());
    }

    @Test
    void testRegistrationMobileAndEditProfileWithAvatar() {
        // 1. Registration requires valid mobile number
        com.codeclash.dto.RegisterRequest invalidReg = new com.codeclash.dto.RegisterRequest(
                "new_coder1", "new_coder1@test.com", "secret123", "New Coder", "abc", null);
        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class, () ->
                authService.register(invalidReg));

        com.codeclash.dto.RegisterRequest validReg = new com.codeclash.dto.RegisterRequest(
                "new_coder1", "new_coder1@test.com", "secret123", "New Coder", "+91 9876543210", null);
        com.codeclash.dto.AuthResponse regRes = authService.register(validReg);
        org.junit.jupiter.api.Assertions.assertEquals("new_coder1", regRes.getUsername());

        // Duplicate mobile number rejected
        com.codeclash.dto.RegisterRequest dupMobile = new com.codeclash.dto.RegisterRequest(
                "new_coder2", "new_coder2@test.com", "secret123", "New Coder 2", "9876543210", null);
        org.junit.jupiter.api.Assertions.assertDoesNotThrow(() -> authService.register(dupMobile));
        com.codeclash.dto.RegisterRequest exactDup = new com.codeclash.dto.RegisterRequest(
                "new_coder3", "new_coder3@test.com", "secret123", "New Coder 3", "+919876543210", null);
        org.junit.jupiter.api.Assertions.assertThrows(RuntimeException.class, () ->
                authService.register(exactDup));

        // 2. Existing user without mobile number can add it + update username, email, avatar
        com.codeclash.entity.User legacyUser = userRepository.save(com.codeclash.entity.User.builder()
                .username("legacy_user")
                .email("legacy@test.com")
                .password(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode("pass123"))
                .displayName("Legacy User")
                .coins(50)
                .build());
        org.junit.jupiter.api.Assertions.assertNull(legacyUser.getMobileNumber());

        String samplePng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
        com.codeclash.dto.UpdateProfileRequest updateReq = new com.codeclash.dto.UpdateProfileRequest(
                "legacy_updated", "legacy_new@test.com", null, "9123456789", samplePng);
        com.codeclash.entity.User updated = userServiceForProfile.updateProfile("legacy_user", updateReq);

        org.junit.jupiter.api.Assertions.assertEquals("legacy_updated", updated.getUsername());
        org.junit.jupiter.api.Assertions.assertEquals("legacy_new@test.com", updated.getEmail());
        org.junit.jupiter.api.Assertions.assertEquals("9123456789", updated.getMobileNumber());
        org.junit.jupiter.api.Assertions.assertEquals(samplePng, updated.getAvatarUrl());

        // Reject unsafe SVG/non-image avatar data URLs
        com.codeclash.dto.UpdateProfileRequest badAvatar = new com.codeclash.dto.UpdateProfileRequest(
                null, null, null, null, "data:image/svg+xml;base64,PHN2Zz4=");
        org.junit.jupiter.api.Assertions.assertThrows(IllegalArgumentException.class, () ->
                userServiceForProfile.updateProfile("legacy_updated", badAvatar));

        // 3. Login with updated username works and returns persisted avatarUrl
        com.codeclash.dto.AuthResponse loginRes = authService.login(
                new com.codeclash.dto.AuthRequest("legacy_updated", "pass123"));
        org.junit.jupiter.api.Assertions.assertEquals("legacy_updated", loginRes.getUsername());
        org.junit.jupiter.api.Assertions.assertEquals(samplePng, loginRes.getAvatarUrl());
    }
}
