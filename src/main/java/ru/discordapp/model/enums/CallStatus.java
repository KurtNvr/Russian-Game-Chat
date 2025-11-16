package ru.discordapp.model.enums;

/**
 * Статусы звонка для приватных WebRTC звонков между пользователями
 */
public enum CallStatus {
    RINGING,        // Звонок звонит
    ACTIVE,         // Звонок активен
    ENDED,          // Звонок завершен
    REJECTED,       // Звонок отклонен
    MISSED,         // Пропущенный звонок
    CANCELLED,      // Звонок отменен
    FAILED          // Ошибка звонка
}