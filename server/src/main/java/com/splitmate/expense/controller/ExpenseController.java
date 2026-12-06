package com.splitmate.expense.controller;

import com.splitmate.expense.dto.ExpenseRequest;
import com.splitmate.expense.dto.ExpenseResponse;
import com.splitmate.expense.service.ExpenseService;
import com.splitmate.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
    @RequestMapping("/api/groups/{groupId}/expenses")
public class ExpenseController {
    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) { this.expenseService = expenseService; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenseResponse create(@PathVariable Long groupId, @Valid @RequestBody ExpenseRequest request,
                                  @AuthenticationPrincipal UserPrincipal principal) {
        System.out.println("CREATE EXPENSE CONTROLLER REACHED");
        return expenseService.create(groupId, request, principal.id());
    }

    @GetMapping
    public List<ExpenseResponse> getAll(@PathVariable Long groupId,
                                        @AuthenticationPrincipal UserPrincipal principal) {
        return expenseService.getAll(groupId, principal.id());
    }

    @GetMapping("/{expenseId}")
    public ExpenseResponse getOne(@PathVariable Long groupId, @PathVariable Long expenseId,
                                  @AuthenticationPrincipal UserPrincipal principal) {
        return expenseService.getOne(groupId, expenseId, principal.id());
    }

    @PutMapping("/{expenseId}")
    public ExpenseResponse update(@PathVariable Long groupId, @PathVariable Long expenseId,
                                  @Valid @RequestBody ExpenseRequest request,
                                  @AuthenticationPrincipal UserPrincipal principal) {
        return expenseService.update(groupId, expenseId, request, principal.id());
    }

    @DeleteMapping("/{expenseId}")
    public Map<String, String> delete(@PathVariable Long groupId, @PathVariable Long expenseId,
                                      @AuthenticationPrincipal UserPrincipal principal) {
        expenseService.delete(groupId, expenseId, principal.id());
        return Map.of("message", "Expense deleted successfully");
    }
}
