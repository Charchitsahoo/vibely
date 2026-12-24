import type { PeopleRepository } from '../repositories/people.repository.ts';
import type { SessionRepository } from '../repositories/session.repository.ts';
import type { UserRepository } from '../repositories/user.repository.ts';
import { createLocationService } from './location.service.ts';
import { createPeopleService } from './people.service.ts';
import { createSessionService } from './session.service.ts';
import { createUserChanges } from './user-changes.ts';
import { createUserService } from './user.service.ts';

export interface Repositories {
  peopleRepository: PeopleRepository;
  sessionRepository: SessionRepository;
  userRepository: UserRepository;
}

export type Services = ReturnType<typeof createServices>;

/** The business logic, shared by the REST API and the real-time connections. */
export function createServices(repositories: Repositories) {
  const { peopleRepository, sessionRepository, userRepository } = repositories;
  const userChanges = createUserChanges(userRepository);

  return {
    locations: createLocationService(userRepository, userChanges),
    people: createPeopleService(peopleRepository),
    sessions: createSessionService(sessionRepository, userRepository),
    userChanges,
    users: createUserService(userRepository, userChanges),
  };
}
