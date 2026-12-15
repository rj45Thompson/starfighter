# the wreck-burst check on a slow machine: every wait in it takes eight times longer, as when frames and calls lag
import runpy, sys, pathlib
from playwright.sync_api import Page
wait = Page.wait_for_timeout
Page.wait_for_timeout = lambda self, ms: wait(self, ms * 8)
sys.path.insert(0, str(pathlib.Path(__file__).parent))
runpy.run_path(str(pathlib.Path(__file__).parent / 'wreck-burst.py'), run_name='__main__')
