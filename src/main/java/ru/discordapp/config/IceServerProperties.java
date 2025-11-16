package ru.discordapp.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@ConfigurationProperties(prefix = "webrtc.ice")
public class IceServerProperties {

    private List<IceServer> servers;

    public IceServerProperties() {}

    public IceServerProperties(List<IceServer> servers) {
        this.servers = servers;
    }

    public List<IceServer> getServers() {
        return servers;
    }

    public void setServers(List<IceServer> servers) {
        this.servers = servers;
    }

    public static class IceServer {
        private List<String> urls;
        private String username;
        private String credential;

        public IceServer() {}

        public IceServer(List<String> urls) {
            this.urls = urls;
        }

        public IceServer(List<String> urls, String username, String credential) {
            this.urls = urls;
            this.username = username;
            this.credential = credential;
        }

        public List<String> getUrls() {
            return urls;
        }

        public void setUrls(List<String> urls) {
            this.urls = urls;
        }

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getCredential() {
            return credential;
        }

        public void setCredential(String credential) {
            this.credential = credential;
        }
    }
}