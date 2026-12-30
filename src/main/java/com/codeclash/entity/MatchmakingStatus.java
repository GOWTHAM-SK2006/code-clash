package com.codeclash.entity;

public enum MatchmakingStatus {
    IDLE,
    HUMAN_SEARCHING,
    HUMAN_MATCH_FOUND,
    HUMAN_MATCH_CREATED,
    HUMAN_SEARCH_EXPIRED,
    AI_MATCHMAKING,
    AI_MATCH_CREATED,
    MATCH_CANCELLED,
    ERROR
}
