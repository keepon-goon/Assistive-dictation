package com.assistive.backend.security;

import com.assistive.backend.config.DeviceProperties;
import com.assistive.backend.entity.SysUser;
import com.assistive.backend.mapper.SysUserMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

@Component
public class DeviceTokenFilter extends OncePerRequestFilter {
    public static final String HEADER = "X-Device-Token";

    private final DeviceProperties device;
    private final SysUserMapper users;

    public DeviceTokenFilter(DeviceProperties device, SysUserMapper users) {
        this.device = device;
        this.users = users;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String uri = request.getRequestURI();
        return uri == null || !uri.startsWith("/api/device/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String expected = device.getToken() == null ? "" : device.getToken().strip();
        String given = request.getHeader(HEADER);
        if (expected.isEmpty()) {
            reject(response, "设备听写未启用");
            return;
        }
        if (given == null || !MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                given.strip().getBytes(StandardCharsets.UTF_8))) {
            reject(response, "设备令牌无效");
            return;
        }
        SysUser user = users.selectByUsername(device.getUsername());
        if (user == null || user.getId() == null) {
            reject(response, "听写演示账号还没准备好");
            return;
        }
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                user.getId(), null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        SecurityContextHolder.getContext().setAuthentication(authentication);
        filterChain.doFilter(request, response);
    }

    private static void reject(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"code\":401,\"message\":\"" + message + "\",\"data\":null}");
    }
}
