import type { FriendRepository } from '../repositories/friend.repository.ts';
import type { MessageRepository } from '../repositories/message.repository.ts';
import type { NotificationRepository } from '../repositories/notification.repository.ts';
import type { PeopleRepository } from '../repositories/people.repository.ts';
import type { SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import { createChatService } from './chat.service.ts';
import { createFriendService } from './friend.service.ts';
import { createInteractionService } from './interaction.service.ts';
import { createLocationService } from './location.service.ts';
import { createNotificationService } from './notification.service.ts';
import { createPeopleService } from './people.service.ts';
import { createSessionService } from './session.service.ts';
import { createSocialEvents } from './social-events.ts';
import { createUserChanges } from './user-changes.ts';
import { createUserService } from './user.service.ts';

export interface Repositories {
  friendRepository: FriendRepository;
  messageRepository: MessageRepository;
  notificationRepository: NotificationRepository;
  peopleRepository: PeopleRepository;
  sessionRepository: SessionRepository;
  userRepository: UserRepository;
}

export type Services = ReturnType<typeof createServices>;

/** The business logic, shared by the REST API and the real-time connections. */
export function createServices(repositories: Repositories) {
  const { peopleRepository, sessionRepository, userRepository } = repositories;
  const userChanges = createUserChanges(userRepository);
  const socialEvents = createSocialEvents();
  const notifications = createNotificationService(
    repositories.notificationRepository,
    peopleRepository,
    socialEvents,
  );
  const friends = createFriendService(
    repositories.friendRepository,
    peopleRepository,
    notifications,
    socialEvents,
  );

  return {
    chat: createChatService(repositories.messageRepository, friends, notifications, socialEvents),
    friends,
    interactions: createInteractionService(peopleRepository, friends, notifications, socialEvents),
    locations: createLocationService(userRepository, userChanges),
    people: createPeopleService(peopleRepository, friends),
    notifications,
    sessions: createSessionService(sessionRepository, userRepository),
    socialEvents,
    userChanges,
    users: createUserService(userRepository, userChanges),
  };
}
