import type { Meta, StoryObj } from '@storybook/react';
import { StatusTag } from './StatusTag';

const meta: Meta<typeof StatusTag> = { title: 'Feedback/StatusTag', component: StatusTag };
export default meta;

export const Active: StoryObj<typeof StatusTag> = { args: { value: 'Active' } };
export const Blocked: StoryObj<typeof StatusTag> = { args: { value: 'Blocked' } };
export const Movement: StoryObj<typeof StatusTag> = { args: { value: 'Sale', namespace: 'movement' } };