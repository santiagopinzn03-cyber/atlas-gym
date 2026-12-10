from pathlib import Path
s = Path('src/App.jsx').read_text(encoding='utf-8')
old = """        return (
          <Dashboard
            history={history}
            customExercises={customExercises}
            firstName={saludo}
            onEditName={abrirPerfil}
            onSelectGroup={handleSelectGroup}
            onNavigate={setView}
          />
        )"""
new = """        return (
          <Dashboard
            history={history}
            customExercises={customExercises}
            firstName={saludo}
            onEditName={abrirPerfil}
            onSelectGroup={handleSelectGroup}
            onNavigate={setView}
            reminderPrefs={reminderPrefs}
            onChangeReminderPrefs={updateReminderPrefs}
            notificationPermission={notificationPermission}
            notificationPermissionLabel={getReminderPermissionLabel(notificationPermission)}
            onRequestNotificationPermission={handleRequestNotificationPermission}
            onTestReminder={handleTestReminder}
          />
        )"""
assert old in s
Path('src/App.jsx').write_text(s.replace(old, new), encoding='utf-8')
print('ok')
