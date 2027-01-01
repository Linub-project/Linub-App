import { readEnvironment } from '@/config/environment';

export const authFixtureEnvironment = readEnvironment('local', 'http://127.0.0.1:8871', true);
