package com.assistive.backend.controller;


import com.assistive.backend.common.Result;
import com.assistive.backend.exception.BusinessException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 调试脚手架：仅用于验证全局异常处理与鉴权链路。
 * 注意：/test/** 不在 Spring Security 白名单内，必须携带有效 token 才能访问；
 * 这里禁止返回任何实体（Entity），避免敏感字段外泄。
 */
@RestController
@RequestMapping("/test")
public class TestController {

    @GetMapping("/hello")
    public Result<String> hello(){
        return Result.success("后端相应成功");
    }

    @GetMapping("/error")
    public Result<String> error(){
        int n = 10 / 0;
        return Result.success("cheng!");
    }

    @GetMapping("/testError")
    public Result<String> businessError() {
        throw new BusinessException(400, "这是一个业务异常测试");
    }

}
