import os
import threading
import time
from unittest import mock
import pytest

from server import monitor_parent

@mock.patch('os._exit')
@mock.patch('os.kill')
@mock.patch('os.name', 'posix')
def test_monitor_parent_posix_parent_alive(mock_kill, mock_exit):
    # Setup mock to not raise an exception (parent is alive)
    mock_kill.return_value = None
    
    # Run monitor_parent in a daemon thread so it doesn't block
    t = threading.Thread(target=monitor_parent, args=(12345,), daemon=True)
    t.start()
    
    # Give the thread a moment to loop
    time.sleep(0.1)
    
    # Assert os._exit was not called
    mock_exit.assert_not_called()
    mock_kill.assert_called_with(12345, 0)

@mock.patch('os._exit')
@mock.patch('os.kill')
@mock.patch('os.name', 'posix')
def test_monitor_parent_posix_parent_dead(mock_kill, mock_exit):
    # Setup mock to raise OSError (parent is dead)
    mock_kill.side_effect = OSError("Process not found")
    
    t = threading.Thread(target=monitor_parent, args=(12345,), daemon=True)
    t.start()
    
    # Give the thread a moment to catch the error and call os._exit
    time.sleep(0.1)
    
    # Assert os._exit was called with 0
    mock_exit.assert_called_once_with(0)

@mock.patch('os._exit')
@mock.patch('ctypes.windll.kernel32', create=True)
@mock.patch('os.name', 'nt')
def test_monitor_parent_windows_parent_dead_no_process(mock_kernel32, mock_exit):
    # Setup mock to return 0 for OpenProcess (parent process doesn't exist)
    mock_kernel32.OpenProcess.return_value = 0
    
    t = threading.Thread(target=monitor_parent, args=(12345,), daemon=True)
    t.start()
    
    time.sleep(0.1)
    
    mock_exit.assert_called_once_with(0)
