package com.tktkgg.selfcontrol.filter;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.tktkgg.selfcontrol.exception.ApiProblemDetailFactory;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;

@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class ProfileRequestBodyLimitFilter extends OncePerRequestFilter {
    // JSONで送る際にBase64によって本文が約2.67MiBになり、
    // JSONの項目名なども加わるため、余裕を持たせて 3 MiB にしている。
    private static final int MAX_REQUEST_BYTES = 3 * 1024 * 1024;

    private final ApiProblemDetailFactory problemDetailFactory;

    public ProfileRequestBodyLimitFilter(ApiProblemDetailFactory problemDetailFactory) {
        this.problemDetailFactory = problemDetailFactory;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"PATCH".equals(request.getMethod())
            || !"/api/profile".equals(request.getServletPath());
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        if (request.getContentLengthLong() > MAX_REQUEST_BYTES) {
            writeTooLargeResponse(request, response);
            return;
        }

        byte[] body = request.getInputStream().readNBytes(MAX_REQUEST_BYTES + 1);

        if (body.length > MAX_REQUEST_BYTES) {
            writeTooLargeResponse(request, response);
            return;
        }

        filterChain.doFilter(new CachedBodyRequest(request, body), response);
    }

    private void writeTooLargeResponse(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {
        problemDetailFactory.write(
            response,
            problemDetailFactory.create(
                HttpStatus.CONTENT_TOO_LARGE,
                "REQUEST_BODY_TOO_LARGE",
                "The profile update request is too large.",
                request
            ));
    }

    // Filter が読み取ったリクエスト本文を、
    // 後続の Controller と Jackson が読めるように保存するクラス。
    // HttpServletRequest の動作を引き継ぐため、HttpServletRequestWrapper を継承する。
    private static final class CachedBodyRequest extends HttpServletRequestWrapper {
        private final byte[] body;

        private CachedBodyRequest(HttpServletRequest request, byte[] body) {
            super(request);
            this.body = body;
        }

        @Override
        public ServletInputStream getInputStream() {
            ByteArrayInputStream input = new ByteArrayInputStream(body);

            return new ServletInputStream() {
                @Override
                public int read() {
                    return input.read();
                }

                @Override
                public int read(byte[] bytes, int offset, int length) {
                    return input.read(bytes, offset, length);
                }

                @Override
                public boolean isFinished() {
                    return input.available() == 0;
                }

                @Override
                public boolean isReady() {
                    return true;
                }

                @Override
                public void setReadListener(ReadListener readListener) {
                    throw new UnsupportedOperationException(
                        "Asynchronous reads are not supported."
                    );
                }
            };
        }

        @Override
        public BufferedReader getReader() throws IOException {
            String encoding = getCharacterEncoding();
            Charset charset = encoding == null
                ? StandardCharsets.UTF_8 : Charset.forName(encoding);
            
            return new BufferedReader(
                new InputStreamReader(getInputStream(), charset)
            );
        }

        @Override
        public int getContentLength() {
            return body.length;
        }

        @Override
        public long getContentLengthLong() {
            return body.length;
        }
    }
}
