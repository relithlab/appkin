"""Actual UI checks for Focus Grove 2, with read-only persisted-state evidence."""
import re
import time

class HarnessSelectorError(Exception):
    pass


def rows(d, label):
    tables = d.database(label)
    expected = ('study_tasks', 'focus_sessions', 'daily_goals', 'local_preferences')
    if not all(key in tables for key in expected):
        raise HarnessSelectorError('unexpected storage schema: ' + repr(list(tables)))
    return {key: tables[key] for key in expected}


def newest(d, label):
    sessions = rows(d, label)['focus_sessions']
    assert sessions, 'A real planted session must be persisted'
    return max(sessions, key=lambda item: item['startedAt'])


def running(d, label, original):
    found = [item for item in rows(d, label)['focus_sessions'] if item['status'] == 'RUNNING']
    assert len(found) == 1 and found[0]['id'] == original['id'], 'Restore the same single running session'
    assert found[0]['deadlineAt'] == original['deadlineAt'], 'Recovery must preserve the real deadline'


def slider(d, fraction, label):
    nodes = [n for n in d.nodes() if n.get('class') == 'android.widget.SeekBar'
             and label.lower() in (n.get('content-desc') or '').lower()
             and n.get('enabled') == 'true' and n.get('bounds') != '[0,0][0,0]']
    if not nodes:
        raise HarnessSelectorError('accessible slider missing: ' + label)
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', nodes[0].get('bounds')))
    inset = min(16, (x2-x1)//10)
    d.adb('shell', 'input', 'tap', round(x1+inset+(x2-x1-2*inset)*fraction), (y1+y2)//2)
    time.sleep(.5)


def completion(d, original):
    while True:
        left = original['deadlineAt']/1000 + 2 - float(d.adb('shell', 'date', '+%s').strip())
        if left <= 0: break
        time.sleep(min(8, left))
    d.launch()
    found = next(s for s in rows(d, 'completion')['focus_sessions'] if s['id'] == original['id'])
    assert found['status'] == 'COMPLETED', 'A real elapsed timer must complete'
    return found


def playing(d, pid, expected):
    deadline = time.monotonic()+8
    while True:
        audio = d.adb('shell', 'dumpsys', 'audio')
        (d.out/'audio-state.txt').write_text(audio)
        active = any(re.search(r'[/ ]'+re.escape(pid)+r'\b', line) and 'state:started' in line
                     and 'AudioPlaybackConfiguration' in line for line in audio.splitlines())
        if active == expected: return
        assert time.monotonic() < deadline, 'Real application audio playback state differs'
        time.sleep(.3)


def run_cases(d):
    deadline = time.monotonic()+30
    while 'Ready to focus?' not in d.texts() and time.monotonic() < deadline: time.sleep(.5)
    assert 'Ready to focus?' in d.texts(), 'The actual home screen must load'
    initial = rows(d, 'initial')
    assert not initial['study_tasks'] and not initial['focus_sessions'], 'No fabricated tasks or history'
    d.screenshot('home-empty')
    d.tap('Forest')
    assert 'No trees yet' in d.texts()
    d.screenshot('forest-empty')
    d.tap('Return to Focus')
    d.passed('Fresh installation, real empty forest and navigation')

    # Controls below are bound to the generated UI, not the previous app schema.
    d.tap('Add task')
    d.edit('Biology')
    d.tap('Save')
    # Completing the editor can return to the task list; explicitly select the task.
    if 'Ready to focus?' not in d.texts(): d.tap('Select')
    d.restart()
    data = rows(d, 'created-task')
    task = next(t for t in data['study_tasks'] if t['name'] == 'Biology')
    assert data['local_preferences'][0]['selectedTaskId'] == task['id']
    assert task['completedAt'] is None
    d.screenshot('home-ready')
    plant = d.seek('Plant', scroll=False)
    assert plant.get('enabled') == 'true', 'Plant must be reachable in the initial portrait viewport'
    d.passed('Create and select a study task; persist task and selection across restart')

    d.tap('Daily goal')
    d.edit('0')
    assert 'Enter 1–720 minutes' in d.texts(), 'Reject invalid daily goals'
    d.edit('1')
    d.tap('Save')
    if 'Ready to focus?' not in d.texts(): d.tap('Close')
    data = rows(d, 'daily-goal')
    assert any(g['minutes'] == 1 for g in data['daily_goals'])
    d.passed('Daily goal rejects zero and durably saves a valid minute target')

    d.tap('Tasks & daily goal')
    d.tap('Add task')
    d.edit('Chemistry', label='Task name')
    d.tap('Save')
    d.tap('Actions for Chemistry')
    d.tap('Rename')
    d.rotate(1)
    d.edit('Chemistry revision', label='Task name', capture='task-rename-keyboard')
    d.tap('Save')
    data = rows(d, 'task-renamed')
    renamed = next(t for t in data['study_tasks'] if t['name'] == 'Chemistry revision')
    d.rotate(0)
    d.tap('Actions for Chemistry revision')
    d.tap('Complete')
    assert next(t for t in rows(d, 'task-completed')['study_tasks'] if t['id'] == renamed['id'])['completedAt'] is not None
    d.tap('Actions for Chemistry revision')
    d.tap('Delete')
    d.tap('Cancel')
    assert any(t['id'] == renamed['id'] for t in rows(d, 'delete-cancel')['study_tasks'])
    d.tap('Actions for Chemistry revision')
    d.tap('Delete')
    d.tap('Delete')
    assert not any(t['id'] == renamed['id'] for t in rows(d, 'delete-confirm')['study_tasks'])
    d.tap('Close')
    d.passed('Task rename with landscape keyboard, completion, delete cancellation and confirmed removal')

    d.tap('Tasks & daily goal')
    d.tap('Add task')
    d.edit('Physics draft', label='Task name')
    d.tap('Cancel')
    d.tap('Actions for Biology')
    d.tap('Rename')
    d.edit('Biology draft', label='Task name')
    d.tap('Cancel')
    d.tap('Add task')
    assert any(n.get('class') == 'android.widget.EditText' and n.get('text') == 'Physics draft' for n in d.nodes()), 'Retain the unsaved new task when opening another editor'
    d.tap('Cancel')
    d.tap('Actions for Biology')
    d.tap('Rename')
    assert any(n.get('class') == 'android.widget.EditText' and n.get('text') == 'Biology draft' for n in d.nodes()), 'Retain the separate rename draft'
    d.rotate(1)
    assert any(n.get('class') == 'android.widget.EditText' and n.get('text') == 'Biology draft' for n in d.nodes()), 'Retain the correct draft across rotation'
    d.screenshot('retained-draft-landscape')
    d.rotate(0)
    d.tap('Discard draft')
    d.tap('Discard')
    d.tap('Add task')
    assert any(n.get('class') == 'android.widget.EditText' and n.get('text') == 'Physics draft' for n in d.nodes()), 'Discarding a rename cannot discard the separate new-task draft'
    d.tap('Discard draft')
    d.tap('Discard')
    d.tap('Close')
    assert [t['name'] for t in rows(d, 'drafts-discarded')['study_tasks']] == ['Biology']
    d.passed('Unsaved new-task and rename drafts survive editor switches and rotation until explicit discard')

    # Set a real two-minute session through visible duration controls only.
    decrease = d.seek('Decrease duration', scroll=False)
    for _ in range(23): d.tap_node(decrease)
    # The control stays in a fixed layout slot. Every tap is real UI input;
    # reconcile any ignored busy-state tap against read-only durable state.
    minutes = rows(d, 'duration-selected')['local_preferences'][0]['durationMinutes']
    for attempt in range(24):
        if minutes <= 2: break
        d.tap('Decrease duration', scroll=False)
        minutes = rows(d, 'duration-retry-' + str(attempt))['local_preferences'][0]['durationMinutes']
    assert minutes == 2
    assert '02:00' in d.texts(), 'Visible duration must match the persisted selection'
    d.tap('Plant')
    original = newest(d, 'session-started')
    assert original['status'] == 'RUNNING' and original['durationMinutes'] == 2
    assert original['taskNameSnapshot'] == 'Biology'
    before = d.texts()
    d.screenshot('session-growing')
    time.sleep(2)
    assert d.texts() != before, 'Countdown must visibly advance'
    d.passed('Start a durable real two-minute timer with a visible live countdown')

    d.tap('Focus sounds')
    d.tap('Rain')
    d.tap('Play')
    pid = d.adb('shell', 'pidof', d.package).strip()
    playing(d, pid, True)
    slider(d, .2, 'Volume')
    assert 0 < rows(d, 'sound-volume')['local_preferences'][0]['volumePercent'] < 50, 'Persist the visible volume adjustment'
    d.tap('Pause')
    playing(d, pid, False)
    d.tap('Play')
    playing(d, pid, True)
    d.tap('Close')
    d.passed('Actual bundled focus sound playback, volume persistence and pause on the application audio player')

    d.rotate(1)
    running(d, 'rotated', original)
    d.screenshot('session-landscape')
    d.rotate(0)
    d.adb('shell', 'input', 'keyevent', 'KEYCODE_HOME')
    d.adb('shell', 'input', 'keyevent', 'KEYCODE_SLEEP')
    time.sleep(2)
    d.adb('shell', 'input', 'keyevent', 'KEYCODE_WAKEUP')
    d.adb('shell', 'wm', 'dismiss-keyguard')
    d.restart()
    # Rotation, background and process loss preserve the original deadline.
    found = next(s for s in rows(d, 'restored')['focus_sessions'] if s['id'] == original['id'])
    assert found['deadlineAt'] == original['deadlineAt']
    assert found['status'] in ('RUNNING', 'COMPLETED')
    d.screenshot('session-restored')
    d.passed('Rotation, background, lock and process restart preserve the session and deadline')

    completion(d, original)
    assert 'Tree grown!' in d.texts(), 'Completion must immediately expose its retained result'
    d.screenshot('session-completed')
    d.restart()
    assert 'Tree grown!' in d.texts(), 'Completed tree remains until explicitly acknowledged'
    data = rows(d, 'completed-after-restart')
    assert len([s for s in data['focus_sessions'] if s['status'] == 'COMPLETED']) == 1
    d.tap('Continue')
    d.tap('Forest')
    assert '1 trees' in d.texts()
    d.screenshot('forest-earned-tree')
    d.rotate(1)
    d.screenshot('forest-landscape')
    d.rotate(0)
    d.tap('Return to Focus')
    d.tap('Stats')
    assert 'Total focused time: 2 min' in d.texts()
    assert '1 consecutive goal days' in d.texts()
    d.screenshot('stats-day')
    d.tap('Week')
    assert 'Total focused time: 2 min' in d.texts()
    d.screenshot('stats-week')
    d.passed('Real elapsed completion awards one tree and exactly two minutes in forest, goal, streak and weekly stats')

    d.tap('Return to Focus')
    d.tap('Plant')
    abandoned = newest(d, 'second-session')
    d.tap('Give Up')
    d.tap('Keep focusing')
    running(d, 'give-up-cancel', abandoned)
    d.tap('Give Up')
    d.tap('Give Up')
    assert 'Tree withered' in d.texts()
    d.screenshot('session-withered')
    data = rows(d, 'abandoned')
    assert next(s for s in data['focus_sessions'] if s['id'] == abandoned['id'])['status'] == 'ABANDONED'
    assert len([s for s in data['focus_sessions'] if s['status'] == 'COMPLETED']) == 1
    d.restart()
    assert 'Tree withered' in d.texts()
    d.tap('Continue')
    d.passed('Give Up cancel preserves the session; confirmation retains a withered tree and earns no completed credit')
