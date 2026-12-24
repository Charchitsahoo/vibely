import { describe } from 'node:test';
import { createMemoryRepositories } from './memory-repositories.ts';
import { testRepositories } from './repository-contract.ts';

describe('in-memory repositories', () => {
  testRepositories(createMemoryRepositories());
});
