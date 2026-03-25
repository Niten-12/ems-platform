package com.ems.backend.Service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import com.ems.backend.dto.request.UpdateUserRequestDTO;
import com.ems.backend.dto.request.UserRequestDTO;
import com.ems.backend.dto.response.ActionMessageResponse;
import com.ems.backend.dto.response.UserResponseDTO;
import com.ems.backend.exception.ForbiddenException;
import com.ems.backend.exception.UnauthorizedException;
import com.ems.backend.model.AuthProviderType;
import com.ems.backend.model.Role;
import com.ems.backend.model.User;
import com.ems.backend.model.UserStatus;
import com.ems.backend.repository.UserRepository;
import com.ems.backend.Service.UserService.GoogleSsoLoginResult;
import com.ems.backend.Service.UserService.GoogleSsoOutcome;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    private BCryptPasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, passwordEncoder);
    }

    @Test
    void createUser_blocksAdminCreation() {
        UserRequestDTO request = new UserRequestDTO();
        request.setName("Second Admin");
        request.setEmail("second-admin@test.com");
        request.setPassword("password123");
        request.setRole("ADMIN");

        assertThrows(ForbiddenException.class, () -> userService.createUser(request));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void deleteUser_blocksExistingAdminDeletion() {
        User admin = buildUser(4L, "Admin User", "admin@test.com", Role.ADMIN, UserStatus.ACTIVE);
        when(userRepository.findById(4L)).thenReturn(Optional.of(admin));

        assertThrows(ForbiddenException.class, () -> userService.deleteUser(4L));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void updateUser_keepsAdminRoleFixed() {
        User admin = buildUser(4L, "Admin User", "admin@test.com", Role.ADMIN, UserStatus.ACTIVE);
        when(userRepository.findById(4L)).thenReturn(Optional.of(admin));
        when(userRepository.findByEmail("new-admin@test.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateUserRequestDTO request = new UpdateUserRequestDTO();
        request.setName("Updated Admin");
        request.setEmail("new-admin@test.com");
        request.setPassword("newpassword123");

        UserResponseDTO response = userService.updateUser(4L, request);

        assertEquals("Updated Admin", response.getName());
        assertEquals("new-admin@test.com", response.getEmail());
        assertEquals("ADMIN", response.getRole());
        assertEquals("ACTIVE", response.getStatus());
    }

    @Test
    void deactivateAndActivateUser_updatesStatus() {
        User manager = buildUser(7L, "Manager", "manager@test.com", Role.MANAGER, UserStatus.ACTIVE);
        when(userRepository.findById(7L)).thenReturn(Optional.of(manager));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ActionMessageResponse deactivateResponse = userService.deactivateUser(7L);
        assertEquals("User deactivated successfully", deactivateResponse.getMessage());
        assertEquals(UserStatus.INACTIVE, manager.getStatus());

        ActionMessageResponse activateResponse = userService.activateUser(7L);
        assertEquals("User activated successfully", activateResponse.getMessage());
        assertEquals(UserStatus.ACTIVE, manager.getStatus());
    }

    @Test
    void deleteUser_softDeletesManagedUser() {
        User employee = buildUser(9L, "Employee", "employee@test.com", Role.EMPLOYEE, UserStatus.ACTIVE);
        when(userRepository.findById(9L)).thenReturn(Optional.of(employee));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ActionMessageResponse response = userService.deleteUser(9L);

        assertEquals("User deleted successfully", response.getMessage());
        assertEquals(UserStatus.DELETED, employee.getStatus());
        assertNotNull(employee.getDeletedAt());

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertEquals(UserStatus.DELETED, captor.getValue().getStatus());
    }

    @Test
    void authenticate_rejectsInactiveUsers() {
        User inactiveUser = buildUser(11L, "Dormant", "inactive@test.com", Role.EMPLOYEE, UserStatus.INACTIVE);
        inactiveUser.setPassword(passwordEncoder.encode("password123"));
        when(userRepository.findByEmail("inactive@test.com")).thenReturn(Optional.of(inactiveUser));

        assertThrows(UnauthorizedException.class, () -> userService.authenticate("inactive@test.com", "password123"));
    }

    @Test
    void processGoogleSsoUser_createsInactiveEmployeeWhenEmailIsNew() {
        when(userRepository.findByEmail("new-google@test.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        GoogleSsoLoginResult result = userService.processGoogleSsoUser("New Google User", "new-google@test.com");

        assertEquals(GoogleSsoOutcome.PENDING_APPROVAL, result.outcome());
        assertTrue(result.newlyCreated());
        assertEquals(UserStatus.INACTIVE, result.user().getStatus());
        assertEquals(Role.EMPLOYEE, result.user().getRole());
        assertEquals(AuthProviderType.GOOGLE, result.user().getAuthProvider());
        assertEquals("new-google@test.com", result.user().getEmail());
        assertNotNull(result.user().getPassword());
    }

    @Test
    void processGoogleSsoUser_blocksDeletedUser() {
        User deletedUser = buildUser(13L, "Deleted User", "deleted@test.com", Role.EMPLOYEE, UserStatus.DELETED);
        when(userRepository.findByEmail("deleted@test.com")).thenReturn(Optional.of(deletedUser));

        GoogleSsoLoginResult result = userService.processGoogleSsoUser("Deleted User", "deleted@test.com");

        assertEquals(GoogleSsoOutcome.BLOCKED, result.outcome());
        assertEquals(deletedUser, result.user());
    }

    @Test
    void processGoogleSsoUser_requiresLocalUsersToUsePasswordLogin() {
        User existingUser = buildUser(12L, "Verified User", "verified@test.com", Role.MANAGER, UserStatus.ACTIVE);
        when(userRepository.findByEmail("verified@test.com")).thenReturn(Optional.of(existingUser));

        GoogleSsoLoginResult result = userService.processGoogleSsoUser("Verified User", "verified@test.com");

        assertEquals(GoogleSsoOutcome.LOCAL_LOGIN_ONLY, result.outcome());
        assertEquals(existingUser, result.user());
    }

    @Test
    void processGoogleSsoUser_approvesActiveExistingGoogleUser() {
        User existingGoogleUser = buildUser(14L, "Verified Google User", "verified-google@test.com", Role.MANAGER,
                UserStatus.ACTIVE);
        existingGoogleUser.setAuthProvider(AuthProviderType.GOOGLE);
        when(userRepository.findByEmail("verified-google@test.com")).thenReturn(Optional.of(existingGoogleUser));

        GoogleSsoLoginResult result = userService.processGoogleSsoUser(
                "Verified Google User",
                "verified-google@test.com");

        assertEquals(GoogleSsoOutcome.APPROVED, result.outcome());
        assertEquals(existingGoogleUser, result.user());
    }

    private User buildUser(Long id, String name, String email, Role role, UserStatus status) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("password123"));
        user.setRole(role);
        user.setStatus(status);
        user.setAuthProvider(AuthProviderType.LOCAL);
        user.setCreatedAt(LocalDateTime.now());

        try {
            java.lang.reflect.Field idField = User.class.getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(user, id);
        } catch (ReflectiveOperationException ex) {
            throw new RuntimeException(ex);
        }

        return user;
    }
}
