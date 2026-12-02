import json,base64,subprocess
s=open('worker.src.js').read()
s=s.replace('__ADMIN_HTML__',json.dumps(open('admin.html').read()))
s=s.replace('__STAFF_HTML__',json.dumps(open('staff.html').read()))
s=s.replace('__LANDING_HTML__',json.dumps(open('landing.html').read()))
s=s.replace('__SW_JS__',json.dumps(open('sw.js').read()))
s=s.replace('__ICON_B64__',json.dumps(base64.b64encode(open('icon.png','rb').read()).decode()))
open('worker.pre.js','w').write(s)
subprocess.check_call(['npx','esbuild','worker.pre.js','--bundle','--format=esm','--minify','--outfile=worker.js','--log-level=warning'])
