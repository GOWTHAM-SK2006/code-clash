package com.codeclash.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping({
            "/",
            "/login", "/login.html",
            "/register", "/register.html",
            "/dashboard", "/dashboard.html",
            "/profile", "/profile.html",
            "/battle-mode", "/battle-mode.html",
            "/battle", "/battle.html",
            "/battle-room", "/battle-room.html",
            "/events", "/events.html",
            "/bidding", "/bidding.html",
            "/contest", "/contest.html",
            "/contest-problem", "/contest-problem.html",
            "/leaderboard", "/leaderboard.html",
            "/friends", "/friends.html",
            "/learn", "/learn.html",
            "/problems", "/problems.html",
            "/problem", "/problem.html",
            "/about", "/about.html",
            "/admin-dashboard", "/admin-dashboard.html",
            "/maintenance", "/maintenance.html"
    })
    public String forwardToReactApp() {
        return "forward:/index.html";
    }
}

