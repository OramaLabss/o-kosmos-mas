// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ChildProfile } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { GcseHubScreen } from '../gcse/GcseHubScreen';
import { MiddleSchoolHubScreen } from '../middle-school/MiddleSchoolHubScreen';

function seedFamilyModeChild(): ChildProfile {
  const child: ChildProfile = {
    id: 'child-alex',
    displayName: 'Alexandros',
    age: 13,
    classroomId: null, // Family Self-Paced Mode — all modules open
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 25,
    laurelPoints: 10,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };

  usePlatformStore.setState({
    accountRole: 'parent',
    children: [child],
    activeChildId: child.id,
    classroom: null,
    classrooms: [],
  });

  return child;
}

describe('Middle School (Y3–6) & GCSE (Y7–11) Hub Integration', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetAccountState();
    seedFamilyModeChild();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders MiddleSchoolHubScreen with Year 3–6 modules and 3-tier switcher', () => {
    render(
      <MemoryRouter initialEntries={['/kid/middle-school']}>
        <Routes>
          <Route path="/kid/middle-school" element={<MiddleSchoolHubScreen />} />
          <Route path="/kid/middle-school/:levelId" element={<MiddleSchoolHubScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    // 3 Year 3–6 module groups
    expect(screen.getByRole('heading', { level: 2, name: /Άρθρα ο \/ η \/ το/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Φτιάξε την Πρόταση/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Μικροί Διάλογοι/i })).toBeInTheDocument();

    // 3-tier school section switcher
    expect(screen.getAllByRole('button', { name: /Lower \(R–Y2\)/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /Middle \(Y3–6\)/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /GCSE \(Y7–11\)/i }).length).toBeGreaterThan(0);
  });

  it('renders GcseHubScreen with Pearson Edexcel themes, Verbs & Tenses, Exam Practice, and 4 difficulty controls when opening a theme', () => {
    render(
      <MemoryRouter initialEntries={['/kid/gcse']}>
        <Routes>
          <Route path="/kid/gcse" element={<GcseHubScreen />} />
          <Route path="/kid/gcse/:levelId" element={<GcseHubScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    // Pearson Edexcel GCSE Greek header & main sections
    expect(screen.getByText(/Pearson Edexcel GCSE Greek \(1GK0\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Identity & Culture/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Verbs & Tenses/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Exam Reading & Translation/i)).toBeInTheDocument();

    // Open Theme 1 (Identity & Culture) and verify Basic / Intermediate / Advanced / Extra difficulty controls
    fireEvent.click(screen.getByRole('button', { name: /Identity & Culture/i }));

    expect(screen.getByRole('button', { name: /Basic \(G1–3\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Intermediate \(G4–5\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Advanced \(G6–7\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Extra \(Stretch\) \(G8–9\)/i })).toBeInTheDocument();
  });
});
