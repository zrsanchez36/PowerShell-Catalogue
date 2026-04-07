export const BUILTIN = [
  {
    id:"b1", cat:"Active Directory", title:"Check User Password Status",
    desc:"View password expiry, last set date, and never-expires flag for a specific user.",
    tags:["password","user","AD"],
    code:
`Get-ADUser -Identity "jsmith" \`
  -Properties PasswordLastSet, PasswordExpired, PasswordNeverExpires |
  Format-Table Name, PasswordLastSet, PasswordExpired, PasswordNeverExpires`,
    output:
`Name   PasswordLastSet          PasswordExpired PasswordNeverExpires
------ ------------------------ --------------- --------------------
jsmith 3/15/2026 9:23:14 AM     False           False`,
  },
  {
    id:"b2", cat:"Active Directory", title:"Find All Locked-Out Accounts",
    desc:"List every account currently locked out across the domain.",
    tags:["lockout","user","AD"],
    code:
`Search-ADAccount -LockedOut |
  Select-Object Name, SamAccountName, LockedOut, LastLogonDate |
  Sort-Object Name`,
    output:
`Name           SamAccountName LockedOut LastLogonDate
-------------- -------------- --------- ----------------------------
John Smith     jsmith         True      4/1/2026 8:45:22 AM
Mike Torres    mtorres        True      3/28/2026 11:02:15 AM
Sarah Connor   sconnor        True      4/6/2026 2:13:07 PM`,
  },
  {
    id:"b3", cat:"Active Directory", title:"Unlock a User Account",
    desc:"Unlock a single locked-out Active Directory account and verify the result.",
    tags:["lockout","unlock","AD"],
    code:
`Unlock-ADAccount -Identity "jsmith"
# Verify the account is unlocked
Get-ADUser -Identity "jsmith" -Properties LockedOut |
  Select-Object Name, LockedOut`,
    output:
`Name   LockedOut
------ ---------
jsmith False`,
  },
  {
    id:"b4", cat:"Active Directory", title:"Get All Members of a Group",
    desc:"Recursively retrieve all members (including nested groups) of an AD security group.",
    tags:["group","members","AD"],
    code:
`Get-ADGroupMember -Identity "Domain Admins" -Recursive |
  Select-Object Name, SamAccountName, ObjectClass |
  Sort-Object Name |
  Format-Table -AutoSize`,
    output:
`Name                SamAccountName  ObjectClass
------------------- --------------- -----------
Administrator       Administrator   user
Jane Doe            jdoe            user
John Smith          jsmith          user
SRV-Backup01$       SRV-Backup01$   computer`,
  },
  {
    id:"b5", cat:"Active Directory", title:"Export Last Logon for All Users",
    desc:"Export all enabled AD users with their last logon timestamp to a CSV.",
    tags:["logon","audit","export"],
    code:
`Get-ADUser -Filter {Enabled -eq $true} \`
  -Properties LastLogonDate, Department |
  Select-Object Name, SamAccountName, Department, LastLogonDate |
  Sort-Object LastLogonDate -Descending |
  Export-Csv -Path "C:\\Reports\\LastLogon.csv" -NoTypeInformation`,
    output:
`(No console output — data written to file)
C:\\Reports\\LastLogon.csv  →  247 records exported`,
  },
  {
    id:"b6", cat:"Active Directory", title:"Disable Inactive Accounts (90+ Days)",
    desc:"Find and disable accounts that haven't logged in for over 90 days.",
    tags:["cleanup","security","inactive"],
    code:
`$cutoff = (Get-Date).AddDays(-90)
Get-ADUser -Filter {LastLogonDate -lt $cutoff -and Enabled -eq $true} \`
  -Properties LastLogonDate |
  ForEach-Object {
    Disable-ADAccount -Identity $_.SamAccountName
    Write-Host "Disabled: $($_.Name) — Last logon: $($_.LastLogonDate)"
  }`,
    output:
`Disabled: Brian Foster — Last logon: 12/01/2025 08:14:33
Disabled: Laura Chen   — Last logon: 11/15/2025 09:52:01
Disabled: Mark Russell — Last logon: 10/30/2025 14:23:44`,
  },
  {
    id:"b7", cat:"System", title:"Get Disk Space on All Drives",
    desc:"Display used and free space for every local fixed disk on the machine.",
    tags:["disk","storage","monitoring"],
    code:
`Get-PSDrive -PSProvider FileSystem |
  Select-Object Name,
    @{N="Used (GB)"; E={[math]::Round($_.Used/1GB,2)}},
    @{N="Free (GB)"; E={[math]::Round($_.Free/1GB,2)}},
    @{N="Total (GB)";E={[math]::Round(($_.Used+$_.Free)/1GB,2)}} |
  Format-Table -AutoSize`,
    output:
`Name Used (GB) Free (GB) Total (GB)
---- --------- --------- ----------
C       142.31     77.69     220.00
D        48.90    451.10     500.00`,
  },
  {
    id:"b8", cat:"System", title:"Top 10 Processes by CPU",
    desc:"Show the most CPU-hungry processes currently running on the system.",
    tags:["performance","process","monitoring"],
    code:
`Get-Process |
  Sort-Object CPU -Descending |
  Select-Object -First 10 Name, Id, CPU, \`
    @{N="Mem (MB)"; E={[math]::Round($_.WorkingSet/1MB,1)}} |
  Format-Table -AutoSize`,
    output:
`Name        Id    CPU  Mem (MB)
----------- ----- ---- --------
chrome      4821  42.3   1204.8
Teams       3204  18.9    892.1
explorer    1108   5.2    124.6
svchost     2244   3.8     87.4
SearchHost  5632   2.1    210.3`,
  },
  {
    id:"b9", cat:"System", title:"Get System Uptime",
    desc:"Calculate how long the machine has been running since its last reboot.",
    tags:["uptime","reboot","system"],
    code:
`$boot   = (Get-CimInstance Win32_OperatingSystem).LastBootUpTime
$uptime = (Get-Date) - $boot
"Last Boot : $($boot.ToString('yyyy-MM-dd HH:mm:ss'))"
"Uptime    : $($uptime.Days)d $($uptime.Hours)h $($uptime.Minutes)m"`,
    output:
`Last Boot : 2026-04-01 06:30:12
Uptime    : 6d 4h 17m`,
  },
  {
    id:"b10", cat:"System", title:"List All Installed Software",
    desc:"Pull a full inventory of installed applications from the registry.",
    tags:["inventory","software","audit"],
    code:
`$paths = @(
  "HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*",
  "HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*"
)
Get-ItemProperty $paths |
  Select-Object DisplayName, DisplayVersion, Publisher, InstallDate |
  Where-Object DisplayName -ne $null |
  Sort-Object DisplayName |
  Export-Csv "C:\\Reports\\InstalledSoftware.csv" -NoTypeInformation`,
    output:
`(No console output — data written to file)
C:\\Reports\\InstalledSoftware.csv  →  312 records exported`,
  },
  {
    id:"b11", cat:"Network", title:"Ping Multiple Hosts in Parallel",
    desc:"Test connectivity to a list of hosts simultaneously and report which are reachable.",
    tags:["ping","connectivity","test"],
    code:
`$hosts = @("server01","server02","dc01","fileserver","8.8.8.8")
$hosts | ForEach-Object -Parallel {
  $result = Test-Connection -ComputerName $_ -Count 1 -Quiet
  [PSCustomObject]@{
    Host   = $_
    Online = $result
    Status = if ($result) {"UP"} else {"DOWN"}
  }
} | Format-Table -AutoSize`,
    output:
`Host        Online Status
----------- ------ ------
8.8.8.8     True   UP
dc01        True   UP
fileserver  False  DOWN
server01    True   UP
server02    True   UP`,
  },
  {
    id:"b12", cat:"Network", title:"Get All Listening TCP Ports",
    desc:"Show which processes are listening on which ports — netstat equivalent.",
    tags:["ports","netstat","security"],
    code:
`Get-NetTCPConnection -State Listen |
  Select-Object LocalAddress, LocalPort,
    @{N="Process"; E={(Get-Process -Id $_.OwningProcess -EA SilentlyContinue).Name}},
    OwningProcess |
  Sort-Object LocalPort |
  Format-Table -AutoSize`,
    output:
`LocalAddress LocalPort Process       OwningProcess
------------ --------- -------       -------------
0.0.0.0            135 svchost                 792
0.0.0.0            445 System                    4
0.0.0.0           3389 svchost                1064
0.0.0.0          49664 lsass                   736`,
  },
  {
    id:"b13", cat:"Network", title:"Flush DNS & Reset Network Stack",
    desc:"Clear the DNS resolver cache and reset Winsock — the first-line network fix.",
    tags:["DNS","network","troubleshoot"],
    code:
`Write-Host "Flushing DNS cache..."  -ForegroundColor Cyan
ipconfig /flushdns
Write-Host "Resetting Winsock..."    -ForegroundColor Cyan
netsh winsock reset
Write-Host "Releasing & renewing IP..." -ForegroundColor Cyan
ipconfig /release
ipconfig /renew
Write-Host "Done. A reboot may be required." -ForegroundColor Green`,
    output:
`Flushing DNS cache...
Successfully flushed the DNS Resolver Cache.
Resetting Winsock...
Netsh command completed successfully.
Releasing & renewing IP...
Windows IP Configuration — IP address released.
Windows IP Configuration — IP address renewed.
Done. A reboot may be required.`,
  },
  {
    id:"b14", cat:"Network", title:"Get Network Adapter Info",
    desc:"Display IP, MAC address, and link speed for all active network adapters.",
    tags:["adapter","IP","MAC"],
    code:
`Get-NetAdapter | Where-Object Status -eq "Up" |
  ForEach-Object {
    $ip = ($_ | Get-NetIPAddress -AddressFamily IPv4 -EA SilentlyContinue).IPAddress
    [PSCustomObject]@{
      Adapter = $_.Name
      IP      = $ip
      MAC     = $_.MacAddress
      Speed   = "$([math]::Round($_.LinkSpeed/1Gb,1)) Gbps"
    }
  } | Format-Table -AutoSize`,
    output:
`Adapter      IP             MAC               Speed
------------ -------------- ----------------- -------
Ethernet     10.0.1.42      D4-BE-D9-A1-C3-F2 1 Gbps
Wi-Fi        192.168.1.105  AC-22-0B-D3-7E-91 0.9 Gbps`,
  },
  {
    id:"b15", cat:"Security & Events", title:"Failed Login Attempts (Last 24h)",
    desc:"Pull Event ID 4625 (failed logon) from the Security log for the past 24 hours.",
    tags:["security","audit","events"],
    code:
`$since = (Get-Date).AddHours(-24)
Get-WinEvent -FilterHashtable @{
  LogName   = "Security"
  Id        = 4625
  StartTime = $since
} -ErrorAction SilentlyContinue |
  Select-Object TimeCreated,
    @{N="User";      E={$_.Properties[5].Value}},
    @{N="Source IP"; E={$_.Properties[19].Value}} |
  Sort-Object TimeCreated -Descending`,
    output:
`TimeCreated           User       Source IP
--------------------- ---------- ---------------
4/7/2026 3:12:44 AM   jsmith     192.168.1.88
4/7/2026 3:12:41 AM   jsmith     192.168.1.88
4/7/2026 2:58:03 AM   admin      10.0.1.201
4/6/2026 11:32:17 PM  svc_backup 172.16.0.14`,
  },
  {
    id:"b16", cat:"Security & Events", title:"Get Recent System Errors",
    desc:"Show the last 20 Error-level entries from the Windows System event log.",
    tags:["events","errors","logs"],
    code:
`Get-WinEvent -LogName System -MaxEvents 500 |
  Where-Object LevelDisplayName -eq "Error" |
  Select-Object -First 20 TimeCreated, Id, ProviderName, Message |
  Format-List`,
    output:
`TimeCreated  : 4/7/2026 6:14:22 AM
Id           : 7034
ProviderName : Service Control Manager
Message      : The Print Spooler service terminated unexpectedly.

TimeCreated  : 4/6/2026 11:58:04 PM
Id           : 41
ProviderName : Microsoft-Windows-Kernel-Power
Message      : The system rebooted without cleanly shutting down first.`,
  },
  {
    id:"b17", cat:"Security & Events", title:"List All Local Administrators",
    desc:"Enumerate every member of the local Administrators group on the current machine.",
    tags:["admin","security","audit"],
    code:
`$group = [ADSI]"WinNT://$env:COMPUTERNAME/Administrators,group"
$group.Invoke("Members") | ForEach-Object {
  $obj = $_.GetType().InvokeMember("Adspath","GetProperty",$null,$_,$null)
  [PSCustomObject]@{
    Name = $obj.Split("/")[-1]
    Path = $obj
  }
} | Format-Table -AutoSize`,
    output:
`Name           Path
-------------- -----------------------------------------------
Administrator  WinNT://WORKGROUP/SRV-PROD01/Administrator
jsmith         WinNT://WORKGROUP/SRV-PROD01/jsmith
Domain Admins  WinNT://CONTOSO/Domain Admins`,
  },
  {
    id:"b18", cat:"Files & Storage", title:"Find Files Modified in Last 24 Hours",
    desc:"Recursively search a directory for any files changed in the last day.",
    tags:["files","search","audit"],
    code:
`$path  = "C:\\Users"
$since = (Get-Date).AddHours(-24)
Get-ChildItem -Path $path -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object LastWriteTime -gt $since |
  Select-Object FullName, LastWriteTime,
    @{N="Size (KB)"; E={[math]::Round($_.Length/1KB,1)}} |
  Sort-Object LastWriteTime -Descending`,
    output:
`FullName                                     LastWriteTime          Size (KB)
-------------------------------------------- ---------------------- ---------
C:\\Users\\jsmith\\Desktop\\report.xlsx       4/7/2026 8:33:11 AM       48.2
C:\\Users\\jsmith\\AppData\\Local\\temp.log   4/7/2026 7:55:04 AM        2.1
C:\\Users\\sconnor\\Documents\\notes.txt      4/7/2026 6:10:52 AM        0.4`,
  },
  {
    id:"b19", cat:"Files & Storage", title:"Get Top 10 Largest Folders",
    desc:"Calculate and rank subdirectory sizes to find where disk space is consumed.",
    tags:["disk","storage","cleanup"],
    code:
`Get-ChildItem -Path "C:\\" -Directory -ErrorAction SilentlyContinue |
  ForEach-Object {
    $size = (Get-ChildItem $_.FullName -Recurse -File -EA SilentlyContinue |
             Measure-Object Length -Sum).Sum
    [PSCustomObject]@{
      Folder    = $_.Name
      "Size GB" = [math]::Round($size/1GB,2)
    }
  } |
  Sort-Object "Size GB" -Descending |
  Select-Object -First 10 |
  Format-Table -AutoSize`,
    output:
`Folder           Size GB
---------------- -------
Users              42.18
Windows            28.64
Program Files      15.33
ProgramData         8.91
Temp                2.47`,
  },
  {
    id:"b20", cat:"Files & Storage", title:"Search File Contents for a String",
    desc:"Grep-style search through all .log files in a directory for a keyword.",
    tags:["search","grep","logs"],
    code:
`$path    = "C:\\Logs"
$pattern = "ERROR"
Get-ChildItem -Path $path -Filter "*.log" -Recurse |
  Select-String -Pattern $pattern |
  Select-Object Path, LineNumber, Line |
  Format-Table -Wrap -AutoSize`,
    output:
`Path                          LineNumber Line
----------------------------- ---------- ------------------------------------------
C:\\Logs\\app-2026-04-07.log         142 [ERROR] Connection timeout: DB01
C:\\Logs\\app-2026-04-07.log         289 [ERROR] Null reference exception in handler
C:\\Logs\\sys-2026-04-06.log          17 [ERROR] Disk write failure on D:\\`,
  },
];

export const CAT_META = {
  "Active Directory": { dot:"#818cf8", badge:"rgba(129,140,248,.15)", text:"#6366f1" },
  "System": { dot:"#38bdf8", badge:"rgba(56,189,248,.12)", text:"#0ea5e9" },
  "Network": { dot:"#34d399", badge:"rgba(52,211,153,.12)", text:"#10b981" },
  "Security & Events": { dot:"#fb7185", badge:"rgba(251,113,133,.12)", text:"#f43f5e" },
  "Files & Storage": { dot:"#fbbf24", badge:"rgba(251,191,36,.12)", text:"#d97706" },
};

export const DEFAULT_META = {
  dot:"#94a3b8",
  badge:"rgba(148,163,184,.12)",
  text:"#64748b",
};

export const BUILTIN_CATS = Object.keys(CAT_META);

export const SORT_OPTIONS = [
  { value:"title-asc", label:"Title A–Z" },
  { value:"title-desc", label:"Title Z–A" },
  { value:"updated-desc", label:"Recently updated" },
  { value:"updated-asc", label:"Oldest updated" },
  { value:"cat-asc", label:"Category" },
  { value:"favorites-first", label:"Favorites first" },
];

export const EMPTY_FORM = {
  title:"",
  cat:"Active Directory",
  customCat:"",
  desc:"",
  tags:"",
  code:"",
  output:"",
  prerequisites:"",
  modules:"",
  requiresAdmin:false,
  safety:"safe",
  psVersion:"PowerShell 5.1 / 7.x",
  environment:"",
  author:"",
  notes:"",
};

export function getCat(category) {
  return CAT_META[category] || DEFAULT_META;
}
