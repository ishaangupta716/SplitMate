package com.splitmate.settlement.controller;

import com.splitmate.security.UserPrincipal;
import com.splitmate.settlement.dto.*;
import com.splitmate.settlement.service.SettlementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/groups/{groupId}")
public class SettlementController {
    private final SettlementService service;
    public SettlementController(SettlementService service) { this.service = service; }

    @GetMapping("/balances")
    public GroupBalanceResponse balances(@PathVariable Long groupId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.getBalances(groupId, principal.id());
    }

    @GetMapping("/settlements/suggestions")
    public List<SettlementSuggestionResponse> suggestions(@PathVariable Long groupId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.getSuggestions(groupId, principal.id());
    }

    @PostMapping("/settlements")
    @ResponseStatus(HttpStatus.CREATED)
    public SettlementResponse create(@PathVariable Long groupId, @Valid @RequestBody SettlementRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.createSettlement(groupId, request, principal.id());
    }

    @GetMapping("/settlements")
    public List<SettlementResponse> history(@PathVariable Long groupId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.getSettlements(groupId, principal.id());
    }
}
