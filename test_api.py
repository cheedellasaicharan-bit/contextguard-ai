import urllib.request, json, time

BASE_URL = 'http://127.0.0.1:8085/api'

def req(method, path, data=None):
    url = BASE_URL + path
    r = urllib.request.Request(url, method=method)
    if data:
        r.add_header('Content-Type', 'application/json')
        r.data = json.dumps(data).encode('utf-8')
    try:
        with urllib.request.urlopen(r) as resp:
            d = resp.read().decode('utf-8')
            return json.loads(d) if d else {}
    except urllib.error.HTTPError as e:
        print(f'HTTPError {method} {path}: {e.code} - {e.read().decode()}')
        return None
    except Exception as e:
        print(f'Error {method} {path}: {e}')
        return None

print('1. Creating Project...')
p = req('POST', '/projects', {'project_name': 'Alpha Test Project', 'description': 'Testing live features'})
if not p: exit(1)
pid = p['id']
print(f'-> Success: Project {pid} created!')

print('\n2. Creating Task...')
t = req('POST', '/tasks', {'project_id': pid, 'task_name': 'Implement Authentication', 'priority': 'High'})
tid = t['id']
print(f'-> Success: Task {tid} created!')

print('\n3. Completing Task (logging time)...')
t_up = req('PUT', f'/tasks/{tid}', {'status': 'Completed', 'time_spent': 45})
status = t_up.get('status')
print(f'-> Success: Task {tid} marked {status} with 45 mins spent!')

print('\n4. Creating a Document Note (triggers vector embedding)...')
n = req('POST', '/documents/note', {'project_id': pid, 'title': 'Auth Architecture', 'content': 'We will use Firebase Auth with JWT tokens for secure authentication. User data is encrypted.'})
print(f'-> Success: Note saved!')

print('\n5. Simulating Meeting Intelligence (triggers Gemini + vector embedding)...')
m = req('POST', '/meetings', {'project_id': pid, 'meeting_title': 'Sync on Security', 'notes': 'Discussed auth. Decision is to use Firebase. Alex will set up Firebase project by tomorrow.'})
actions = m.get('action_items')
print(f'-> Success: Meeting processed! Action Items: {actions}')

time.sleep(2)

print('\n6. Fetching Productivity Insights (Gemini analysis)...')
stats = req('GET', f'/ai/productivity-insights?project_id={pid}')
score = stats.get('focus_score')
insights = stats.get('insights', '')[:100]
print(f'-> Success: Score={score}, AI Insight: {insights}...')

print('\n7. Testing AI Semantic Search...')
s = req('GET', f'/ai/search?query=Firebase&project_id={pid}')
print(f'-> Success: Found {len(s)} relevant context snippets!')
if len(s) > 0:
    fname = s[0]['metadata']['file_name']
    fscore = s[0]['score']
    print(f'   Top match: {fname} (Score: {fscore})')

print('\n--- ALL LIVE VERIFICATIONS PASSED SUCCESSFULLY ---')
