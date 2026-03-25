package com.ems.backend.Controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ems.backend.Service.UserService;
import com.ems.backend.dto.request.CreateEmployeeRequestDTO;
import com.ems.backend.dto.response.UserResponseDTO;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/manager")
public class ManagerController {

    private final UserService userService;

    public ManagerController(UserService userService) {
        this.userService = userService;
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @GetMapping("/dashboard")
    public String managerDashboard() {
        return "Welcome Manager";
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @GetMapping("/employees")
    public ResponseEntity<List<UserResponseDTO>> getEmployees() {
        return ResponseEntity.ok(userService.getEmployees());
    }

    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @PostMapping("/employees")
    public ResponseEntity<UserResponseDTO> createEmployee(@Valid @RequestBody CreateEmployeeRequestDTO request) {
        return ResponseEntity.ok(userService.createEmployee(request));
    }
}
