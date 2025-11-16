package ru.discordapp.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.discordapp.model.enums.ChannelType;
import ru.discordapp.model.*;
import ru.discordapp.model.enums.ERole;
import ru.discordapp.repository.*;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashSet;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final PrivateMessageRepository privateMessageRepository;
    private final PasswordEncoder passwordEncoder;
    private final ServerRepository serverRepository;
    private final ChannelRepository channelRepository;
    private final ServerInviteRepository serverInviteRepository;

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        log.info("Starting data initialization...");

        // Создаем роли, если они не существуют
        createRoles();

        // Создаем тестовых пользователей
        User adminUser = createAdminUser();
        User modUser = createModeratorUser();
        User regularUser = createRegularUser();

        // Создаем тестовые серверы
        createTestServers(adminUser, modUser, regularUser);

        // Создаем тестовые сообщения
        createTestMessages(adminUser, modUser, regularUser);

        // Создаем тестовые приватные сообщения
        createTestPrivateMessages(adminUser, modUser, regularUser);

        log.info("Data initialization completed successfully!");
    }

    private void createRoles() {
        if (roleRepository.count() == 0) {
            log.info("Creating default roles...");

            Role adminRole = new Role();
            adminRole.setName(ERole.ROLE_ADMIN);
            roleRepository.save(adminRole);

            Role modRole = new Role();
            modRole.setName(ERole.ROLE_MODERATOR);
            roleRepository.save(modRole);

            Role userRole = new Role();
            userRole.setName(ERole.ROLE_USER);
            roleRepository.save(userRole);

            log.info("Default roles created: ADMIN, MODERATOR, USER");
        }
    }

    private User createAdminUser() {
        return userRepository.findByUsername("admin").orElseGet(() -> {
            log.info("Creating admin user...");

            User admin = new User();
            admin.setUsername("admin");
            admin.setEmail("admin@discordapp.ru");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setFirstName("Администратор");
            admin.setLastName("Системы");

            Role adminRole = roleRepository.findByName(ERole.ROLE_ADMIN)
                    .orElseThrow(() -> new RuntimeException("Admin role not found"));
            admin.setRoles(new HashSet<>(Arrays.asList(adminRole)));

            User savedAdmin = userRepository.save(admin);
            log.info("Admin user created: {}", savedAdmin.getUsername());
            return savedAdmin;
        });
    }

    private User createModeratorUser() {
        return userRepository.findByUsername("moderator").orElseGet(() -> {
            log.info("Creating moderator user...");

            User mod = new User();
            mod.setUsername("moderator");
            mod.setEmail("moderator@discordapp.ru");
            mod.setPassword(passwordEncoder.encode("mod123"));
            mod.setFirstName("Модератор");
            mod.setLastName("Команды");

            Role modRole = roleRepository.findByName(ERole.ROLE_MODERATOR)
                    .orElseThrow(() -> new RuntimeException("Moderator role not found"));
            Role userRole = roleRepository.findByName(ERole.ROLE_USER)
                    .orElseThrow(() -> new RuntimeException("User role not found"));
            mod.setRoles(new HashSet<>(Arrays.asList(modRole, userRole)));

            User savedMod = userRepository.save(mod);
            log.info("Moderator user created: {}", savedMod.getUsername());
            return savedMod;
        });
    }

    private User createRegularUser() {
        return userRepository.findByUsername("user").orElseGet(() -> {
            log.info("Creating regular user...");

            User user = new User();
            user.setUsername("user");
            user.setEmail("user@discordapp.ru");
            user.setPassword(passwordEncoder.encode("user123"));
            user.setFirstName("Обычный");
            user.setLastName("Пользователь");

            Role userRole = roleRepository.findByName(ERole.ROLE_USER)
                    .orElseThrow(() -> new RuntimeException("User role not found"));
            user.setRoles(new HashSet<>(Arrays.asList(userRole)));

            User savedUser = userRepository.save(user);
            log.info("Regular user created: {}", savedUser.getUsername());
            return savedUser;
        });
    }

    private void createTestServers(User adminUser, User modUser, User regularUser) {
        if (serverRepository.count() == 0) {
            log.info("Creating test servers...");

            // Сервер 1: Russian Gaming Community
            Server gamingServer = new Server();
            gamingServer.setName("Russian Gaming Community");
            gamingServer.setDescription("Лучшее сообщество для русскоязычных геймеров! 🎮");
            gamingServer.setOwner(adminUser);
            gamingServer.setPublic(true);
            gamingServer.setIconUrl("/api/files/server-icons/gaming-community.png");

            // Добавляем участников
            gamingServer.addMember(adminUser);
            gamingServer.addMember(modUser);
            gamingServer.addMember(regularUser);

            // Сохраняем сервер сначала
            Server savedGamingServer = serverRepository.save(gamingServer);

            // Создаем каналы для игрового сервера и сохраняем их
            Channel generalChannel = createAndSaveChannel("general", "Основной чат для общения", ChannelType.TEXT, adminUser, savedGamingServer);
            Channel announcementsChannel = createAndSaveChannel("announcements", "Важные объявления", ChannelType.TEXT, adminUser, savedGamingServer);
            Channel cs2Channel = createAndSaveChannel("cs2", "Обсуждение Counter-Strike 2", ChannelType.TEXT, adminUser, savedGamingServer);
            Channel dota2Channel = createAndSaveChannel("dota2", "Dota 2 общение", ChannelType.TEXT, adminUser, savedGamingServer);
            Channel generalVoice = createAndSaveChannel("General Voice", "Основной голосовой канал", ChannelType.VOICE, adminUser, savedGamingServer);
            Channel gamingVoice = createAndSaveChannel("Gaming Voice", "Для совместных игр", ChannelType.VOICE, adminUser, savedGamingServer);

            // Добавляем каналы к серверу
            savedGamingServer.addChannel(generalChannel);
            savedGamingServer.addChannel(announcementsChannel);
            savedGamingServer.addChannel(cs2Channel);
            savedGamingServer.addChannel(dota2Channel);
            savedGamingServer.addChannel(generalVoice);
            savedGamingServer.addChannel(gamingVoice);

            Server updatedGamingServer = serverRepository.save(savedGamingServer);
            log.info("Gaming server created: {} with {} channels", updatedGamingServer.getName(), updatedGamingServer.getChannels().size());

            // Сервер 2: Developers Hub
            Server devServer = new Server();
            devServer.setName("Developers Hub");
            devServer.setDescription("Сообщество разработчиков и программистов 💻");
            devServer.setOwner(modUser);
            devServer.setPublic(true);
            devServer.setIconUrl("/api/files/server-icons/developers-hub.png");

            // Добавляем участников
            devServer.addMember(modUser);
            devServer.addMember(adminUser);

            // Сохраняем сервер
            Server savedDevServer = serverRepository.save(devServer);

            // Создаем каналы для Dev сервера
            Channel devGeneral = createAndSaveChannel("general", "Основной чат разработчиков", ChannelType.TEXT, modUser, savedDevServer);
            Channel javaChannel = createAndSaveChannel("java", "Java разработка", ChannelType.TEXT, modUser, savedDevServer);
            Channel springChannel = createAndSaveChannel("spring", "Spring Framework", ChannelType.TEXT, modUser, savedDevServer);
            Channel helpChannel = createAndSaveChannel("help", "Помощь и вопросы", ChannelType.TEXT, modUser, savedDevServer);
            Channel devVoice = createAndSaveChannel("Dev Voice", "Голосовые созвоны", ChannelType.VOICE, modUser, savedDevServer);

            // Добавляем каналы к серверу
            savedDevServer.addChannel(devGeneral);
            savedDevServer.addChannel(javaChannel);
            savedDevServer.addChannel(springChannel);
            savedDevServer.addChannel(helpChannel);
            savedDevServer.addChannel(devVoice);

            Server updatedDevServer = serverRepository.save(savedDevServer);
            log.info("Dev server created: {} with {} channels", updatedDevServer.getName(), updatedDevServer.getChannels().size());

            // Сервер 3: Private Friends Server
            Server friendsServer = new Server();
            friendsServer.setName("Friends Only");
            friendsServer.setDescription("Приватный сервер для друзей 🔒");
            friendsServer.setOwner(regularUser);
            friendsServer.setPublic(false);
            friendsServer.setIconUrl("/api/files/server-icons/friends-only.png");

            // Добавляем только некоторых участников
            friendsServer.addMember(regularUser);
            friendsServer.addMember(adminUser);

            // Сохраняем сервер
            Server savedFriendsServer = serverRepository.save(friendsServer);

            Channel friendsGeneral = createAndSaveChannel("general", "Общение с друзьями", ChannelType.TEXT, regularUser, savedFriendsServer);
            Channel memesChannel = createAndSaveChannel("memes", "Мемы и приколы", ChannelType.TEXT, regularUser, savedFriendsServer);
            Channel friendsVoice = createAndSaveChannel("Friends Voice", "Разговоры с друзьями", ChannelType.VOICE, regularUser, savedFriendsServer);

            // Добавляем каналы к серверу
            savedFriendsServer.addChannel(friendsGeneral);
            savedFriendsServer.addChannel(memesChannel);
            savedFriendsServer.addChannel(friendsVoice);

            Server updatedFriendsServer = serverRepository.save(savedFriendsServer);
            log.info("Friends server created: {} with {} channels", updatedFriendsServer.getName(), updatedFriendsServer.getChannels().size());

            // Создаем тестовые инвайты
            createTestInvites(updatedGamingServer, updatedDevServer, updatedFriendsServer, adminUser, modUser, regularUser);
        }
    }

    // Создания и сохранения каналов
    private Channel createAndSaveChannel(String name, String description, ChannelType type, User createdBy, Server server) {
        Channel channel = createChannel(name, description, type, createdBy, server);
        return channelRepository.save(channel);
    }

    private Channel createChannel(String name, String description, ChannelType type, User createdBy, Server server) {
        Channel channel = new Channel();
        channel.setName(name);
        channel.setDescription(description);
        channel.setType(type);
        channel.setCreatedBy(createdBy);
        channel.setServer(server);
        channel.setPrivate(false); // Все каналы публичные внутри сервера

        // Для голосовых каналов устанавливаем лимиты
        if (type == ChannelType.VOICE) {
            channel.setMaxParticipants(10);
            channel.setCurrentParticipants(0);
        }

        return channel;
    }

    private void createTestInvites(Server gamingServer, Server devServer, Server friendsServer,
                                   User adminUser, User modUser, User regularUser) {
        log.info("Creating test invites...");

        // Публичный инвайт для игрового сервера (без ограничений)
        ServerInvite gamingPublicInvite = new ServerInvite();
        gamingPublicInvite.setInviteCode("GAMING123");
        gamingPublicInvite.setServer(gamingServer);
        gamingPublicInvite.setCreatedBy(adminUser);
        gamingPublicInvite.setMaxUses(100); // Много использований
        serverInviteRepository.save(gamingPublicInvite);

        // Ограниченный инвайт для Dev сервера
        ServerInvite devLimitedInvite = new ServerInvite();
        devLimitedInvite.setInviteCode("DEV456");
        devLimitedInvite.setServer(devServer);
        devLimitedInvite.setCreatedBy(modUser);
        devLimitedInvite.setMaxUses(10); // Только 10 использований
        devLimitedInvite.setExpiresAt(LocalDateTime.now().plusDays(30)); // Действует 30 дней
        serverInviteRepository.save(devLimitedInvite);

        // Приватный инвайт для друзей (одноразовый)
        ServerInvite friendsPrivateInvite = new ServerInvite();
        friendsPrivateInvite.setInviteCode("FRIENDS99");
        friendsPrivateInvite.setServer(friendsServer);
        friendsPrivateInvite.setCreatedBy(regularUser);
        friendsPrivateInvite.setMaxUses(1); // Одноразовый
        friendsPrivateInvite.setExpiresAt(LocalDateTime.now().plusDays(7)); // Действует 7 дней
        serverInviteRepository.save(friendsPrivateInvite);

        // Истекший инвайт для тестирования
        ServerInvite expiredInvite = new ServerInvite();
        expiredInvite.setInviteCode("EXPIRED11");
        expiredInvite.setServer(gamingServer);
        expiredInvite.setCreatedBy(adminUser);
        expiredInvite.setExpiresAt(LocalDateTime.now().minusDays(1)); // Уже истек
        serverInviteRepository.save(expiredInvite);

        log.info("Test invites created: GAMING123, DEV456, FRIENDS99, EXPIRED11");
    }

    private void createTestMessages(User adminUser, User modUser, User regularUser) {
        if (chatMessageRepository.count() == 0) {
            log.info("Creating test chat messages...");

            // Получаем первый канал для тестовых сообщений
            Channel firstChannel = channelRepository.findAll().stream()
                    .filter(channel -> channel.getType() == ChannelType.TEXT)
                    .findFirst()
                    .orElseThrow(() -> new RuntimeException("No text channels found"));

            // Сообщения от админа
            ChatMessage message1 = new ChatMessage();
            message1.setContent("Добро пожаловать на наш сервер! 🎉");
            message1.setUser(adminUser);
            message1.setChannel(firstChannel);
            message1.setTimestamp(LocalDateTime.now().minusMinutes(30));
            chatMessageRepository.save(message1);

            // Сообщения от модератора
            ChatMessage message2 = new ChatMessage();
            message2.setContent("Не забывайте соблюдать правила сообщества!");
            message2.setUser(modUser);
            message2.setChannel(firstChannel);
            message2.setTimestamp(LocalDateTime.now().minusMinutes(25));
            chatMessageRepository.save(message2);

            // Сообщения от обычного пользователя
            ChatMessage message3 = new ChatMessage();
            message3.setContent("Привет всем! Кто сегодня играет? 🎮");
            message3.setUser(regularUser);
            message3.setChannel(firstChannel);
            message3.setTimestamp(LocalDateTime.now().minusMinutes(20));
            chatMessageRepository.save(message3);

            ChatMessage message4 = new ChatMessage();
            message4.setContent("Я готов сыграть в CS2! Добавляйтесь в друзья: user123");
            message4.setUser(regularUser);
            message4.setChannel(firstChannel);
            message4.setTimestamp(LocalDateTime.now().minusMinutes(15));
            chatMessageRepository.save(message4);

            // Ответ от админа
            ChatMessage message5 = new ChatMessage();
            message5.setContent("Я тоже играю! Мой стим: admin_gamer");
            message5.setUser(adminUser);
            message5.setChannel(firstChannel);
            message5.setTimestamp(LocalDateTime.now().minusMinutes(10));
            chatMessageRepository.save(message5);

            log.info("Created {} test chat messages", chatMessageRepository.count());
        }
    }

    private void createTestPrivateMessages(User adminUser, User modUser, User regularUser) {
        if (privateMessageRepository.count() == 0) {
            log.info("Creating test private messages...");

            // Приватное сообщение от пользователя к модератору
            PrivateMessage pm1 = new PrivateMessage();
            pm1.setSender(regularUser);
            pm1.setReceiver(modUser);
            pm1.setContent("Здравствуйте! У меня вопрос по правилам сервера.");
            pm1.setTimestamp(LocalDateTime.now().minusHours(2));
            pm1.setIsRead(false); // Исправлено с setRead на setIsRead
            privateMessageRepository.save(pm1);

            // Ответ от модератора
            PrivateMessage pm2 = new PrivateMessage();
            pm2.setSender(modUser);
            pm2.setReceiver(regularUser);
            pm2.setContent("Привет! Конечно, задавай свой вопрос.");
            pm2.setTimestamp(LocalDateTime.now().minusHours(1));
            pm2.setIsRead(true); // Исправлено с setRead на setIsRead
            privateMessageRepository.save(pm2);

            // Приватное сообщение от админа к модератору
            PrivateMessage pm3 = new PrivateMessage();
            pm3.setSender(adminUser);
            pm3.setReceiver(modUser);
            pm3.setContent("Напомни, чтобы ты проверил новые заявки в модераторы.");
            pm3.setTimestamp(LocalDateTime.now().minusMinutes(30));
            pm3.setIsRead(true); // Исправлено с setRead на setIsRead
            privateMessageRepository.save(pm3);

            log.info("Created {} test private messages", privateMessageRepository.count());
        }
    }
}