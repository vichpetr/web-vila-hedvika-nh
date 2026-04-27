import QRCode from 'qrcode';

export interface EmailData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateFrom: string;
  dateTo: string;
  totalPrice: number;
  variableSymbol: string;
  baseUrl: string;
  bankAccount?: string;
  templateCs?: string;
  templateEn?: string;
}

const colors = {
  primary: '#03335a',
  stone900: '#1c1917',
  stone600: '#57534e',
  stone100: '#f5f5f4',
  white: '#ffffff'
};

// Base64 encoded logo.svg
const LOGO_BASE64 = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+CjwhLS0gQ3JlYXRlZCB3aXRoIElua3NjYXBlIChodHRwOi8vd3d3Lmlua3NjYXBlLm9yZy8pIC0tPgoKPHN2ZwogICB3aWR0aD0iMTc5LjVtbSIKICAgaGVpZ2h0PSI2OG1tIgogICB2aWV3Qm94PSIwIDAgMTc5LjUgNjgiCiAgIHZlcnNpb249IjEuMSIKICAgaWQ9InN2ZzEiCiAgIHhtbDpzcGFjZT0icHJlc2VydmUiCiAgIGlua3NjYXBlOnZlcnNpb249IjEuNCAoZTdjM2ZlYjEsIDIwMjQtMTAtMDkpIgogICBzb2RpcG9kaTpkb2NuYW1lPSJsb2dvLnN2ZyIKICAgeG1sbnM6aW5rc2NhcGU9Imh0dHA6Ly93d3cuaW5rc2NhcGUub3JnL25hbWVzcGFjZXMvaW5rc2NhcGUiCiAgIHhtbG5zOnNvZGlwb2RpPSJodHRwOi8vc29kaXBvZGkuc291cmNlZm9yZ2UubmV0L0RURC9zb2RpcG9kaS0wLmR0ZCIKICAgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIgogICB4bWxuczpzdmc9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48c29kaXBvZGk6bmFtZWR2aWV3CiAgICAgaWQ9Im5hbWVkdmlldzEiCiAgICAgcGFnZWNvbG9yPSIjZmZmZmZmIgogICAgIGJvcmRlcmNvbG9yPSIjMDAwMDAwIgogICAgIGJvcmRlcm9wYWNpdHk9IjAuMjUiCiAgICAgaW5rc2NhcGU6c2hvd3BhZ2VzaGFkb3c9IjIiCiAgICAgaW5rc2NhcGU6cGFnZW9wYWNpdHk9IjAuMCIKICAgICBpbmtzY2FwZTpwYWdlY2hlY2tlcmJvYXJkPSIwIgogICAgIGlua3NjYXBlOmRlc2tjb2xvcj0iI2QxZDFkMSIKICAgICBpbmtzY2FwZTpkb2N1bWVudC11bml0cz0ibW0iCiAgICAgc2hvd2d1aWRlcz0idHJ1ZSIKICAgICBpbmtzY2FwZTp6b29tPSIxLjcwMDI3NDkiCiAgICAgaW5rc2NhcGU6Y3g9IjI0NS44NDI2IgogICAgIGlua3NjYXBlOmN5PSIyOTAuODM1MzIiCiAgICAgaW5rc2NhcGU6d2luZG93LXdpZHRoPSIzODQwIgogICAgIGlua3NjYXBlOndpbmRvdy1oZWlnaHQ9IjIxMDIiCiAgICAgaW5rc2NhcGU6d2luZG93LXg9IjIxNjAiCiAgICAgaW5rc2NhcGU6d2luZG93LXk9IjU0MSIKICAgICBpbmtzY2FwZTp3aW5kb3ctbWF4aW1pemVkPSIxIgogICAgIGlua3NjYXBlOmN1cnJlbnQtbGF5ZXI9ImxheWVyMSI+PHNvZGlwb2RpOmd1aWRlCiAgICAgICBwb3NpdGlvbj0iMTYwLjQxMjI1LC02Ny43NjU0NDkiCiAgICAgICBvcmllbnRhdGlvbj0iMCwtMSIKICAgICAgIGlkPSJndWlkZTEiCiAgICAgICBpbmtzY2FwZTpsb2NrZWQ9ImZhbHNlIiAvPjxzb2RpcG9kaTpndWlkZQogICAgICAgcG9zaXRpb249IjI2NC43MjIzNywtMTkzLjExODgiCiAgICAgICBvcmllbnRhdGlvbj0iMCwtMSIKICAgICAgIGlkPSJndWlkZTM2IgogICAgICAgaW5rc2NhcGU6bG9ja2VkPSJmYWxzZSIgLz48L3NvZGlwb2RpOm5hbWVkdmlldz48ZGVmcwogICAgIGlkPSJkZWZzMSIgLz48ZwogICAgIGlua3NjYXBlOmxhYmVsPSJMYXllciAxIgogICAgIGlua3NjYXBlOmdyb3VwbW9kZT0ibGF5ZXIiCiAgICAgaWQ9ImxheWVyMSI+PGcKICAgICAgIGlkPSJnMTgiCiAgICAgICB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtMjkuODg3NDQzLC02OS43ODE2MjkpIj48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDojZmZmZmZmO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0iTSA5Ny43MDg3MDIsNzQuNDY3MjgxIDQ1LjkzOTg0NCw3NC4wODQzMDkiCiAgICAgICAgIGlkPSJwYXRoMSIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjYyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA5Ny42MjYyNjksNzQuMzA4ODI5IC01MS44NzM2MiwtMC4wNjU3MSAtMTQuOTU3ODA4LDE1Ljg2OTY0IDU3LjIyNjI3OCwtMC4wNTM4OSA1LjY5NzgwMiwtMTIuODczMjUyIDkuNTE5NTE5LC02Ljc2MTM2MSA5LjY4NTQzLDYuODg3NTcgNS43MDQ5LDEyLjgyNjQ1MyAzLjAwMzQ4LC0wLjA0NjgiCiAgICAgICAgIGlkPSJwYXRoMiIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjYyIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjY2NjY2NjY2MiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gMTIxLjc5MTA3LDkyLjI1ODMxMyBoIC00LjkyMjEzIGwgLTUuODEyNjcsLTEzLjMzMTI4OSAtNy43Mzg0MiwtNS42NTM4NTkgLTcuODY0NjIzLDUuNTQ2MDc2IC01Ljg1OTQ3OCwxMy40MjQ4ODQgLTU0LjEyOTIwMSwwLjAxNDE5IC0xLjg4NjAzMSwtMi4xMTI5MzIiCiAgICAgICAgIGlkPSJwYXRoMyIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjY2NjY2NjYyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAzNS40NTAzNjMsOTIuMjU4MzEzIDAuMTY1OTE0LDQ0LjA1MzgwNyIKICAgICAgICAgaWQ9InBhdGg0IgogICAgICAgICBzb2RpcG9kaTpub2RldHlwZXM9ImNjIiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDM1LjIxMjEzMywxMDcuMTUwOSA4Ni40NTI3MjcsLTAuMTI2MjEiCiAgICAgICAgIGlkPSJwYXRoNSIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0iTSAzNS43MTY5NjYsMTA5LjI5NjQ0IEggMTIxLjY2NDg2IgogICAgICAgICBpZD0icGF0aDYiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43MDEzMzY7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAyOS45MTEzMzcsMTM2LjMyOTM5IDkxLjczOTM3MywwLjE0NzQ0IgogICAgICAgICBpZD0icGF0aDciCiAgICAgICAgIHNvZGlwb2RpOm5vZGV0eXBlcz0iY2MiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gNDQuMDQ2NzE5LDEzNi4zMDUwMyAtMC4xMjYyMDksLTIwLjA2NzEzIDIyLjQ2NTA4OCwwLjI1MjQyIDAuMTI2MjA5LDE5LjY4ODUiCiAgICAgICAgIGlkPSJwYXRoOCIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA0MS43NzQ5NjcsMTM2LjA1MjYxIDAuMTI2MjA5LC0yMi4wODY0NiAyNi42Mjk5NjMsMC4xMjYyMSAwLjM3ODYyNiwyMi4zMzg4OCIKICAgICAgICAgaWQ9InBhdGg5IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDM1LjUyNTUzNSwxMzQuMDcyOTkgNS44MzExMDMsLTAuMDE0MiIKICAgICAgICAgaWQ9InBhdGgxMCIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjYyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0iTSA2OC42NTczNDcsMTM0LjAzMzI4IEggOTkuMzI1OTc5IgogICAgICAgICBpZD0icGF0aDExIiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDExNi4yMzc5LDEzNC4xNTk0OSBoIDUuNTUzMTciCiAgICAgICAgIGlkPSJwYXRoMTIiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Ik0gNTUuMTg5OTc0LDEzNi4zMDczMyBWIDExNi4zNzU0MSIKICAgICAgICAgaWQ9InBhdGgxMyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAxMDcuOTE4MjQsMTM2LjQyNjQ0IC0wLjAzOTcsLTE5LjY1Mzk4IgogICAgICAgICBpZD0icGF0aDE0IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDEwMS41NjU0MywxMzYuNTg1MjYgMC4wMzk3LC0yMi4wNzU5OSBoIDEyLjM4Nzk3IGwgMC4yMzgyMywyMS45OTY1OCIKICAgICAgICAgaWQ9InBhdGgxNSIgLz48cGF0aAogICAgICAgICBpZD0icGF0aDE2IgogICAgICAgICBzdHlsZT0iZmlsbDpub25lO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAxMDYuMzg2OSwxMTIuODA4NjUgLTYuNzY3MDExLDAuMDMzIDAuMDc5NDEsMjMuNDY1NjciCiAgICAgICAgIHNvZGlwb2RpOm5vZGV0eXBlcz0iY2NjIiAvPjxwYXRoCiAgICAgICAgIGlkPSJwYXRoMjAiCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDEwOS4xODYyLDExMi43OTQ5OSAwLjIzNzEyLC0xLjQ5Mjc3IC0zLjEzMjc5LDAuMDMwNyAwLjA5NjQsMS40NzU3OCIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjY2NjIiAvPjxwYXRoCiAgICAgICAgIGlkPSJwYXRoMTkiCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDExNi4xNzY4OCwxMzYuNTQ1NTYgLTAuMjc3OTMsLTIzLjc4MzMxIC02LjcxMjc1LDAuMDMyNyIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjY2MiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gMTA2LjM4MzgyLDExMi43Mzg5OSAwLjMwNTI4LDEuNzQ4MDkgMi4xMjk1MywwLjAxMjggMC40NDk1OCwtMi4xNzQ0IgogICAgICAgICBpZD0icGF0aDIxIgogICAgICAgICBzb2RpcG9kaTpub2RldHlwZXM9ImNjY2MiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gMTAxLjU4Mjc1LDExNi45MDQwNSAxMi4zNDU2OCwwLjAzMTYiCiAgICAgICAgIGlkPSJwYXRoMjIiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gMTAzLjA3MDU2LDExOC41ODE4IHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gMTAzLjEzNDQ5LDEyNC4xMTU2NSB2IDQuMTE1MjIgaCAzLjEwMjI1IGwgLTAuMDMxNywtNC4xNzg1NCB6IgogICAgICAgICBpZD0icGF0aDIzLTMiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gMTAzLjIyMzMsMTI5LjY3NjYyIHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtNSIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAxMDkuMzUzMTUsMTE4LjYwMzc5IHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtNyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAxMDkuNDE3MDgsMTI0LjEzNzY0IHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtMy01IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDEwOS41MDU4OSwxMjkuNjk4NjEgdiA0LjExNTIyIGggMy4xMDIyNSBsIC0wLjAzMTcsLTQuMTc4NTQgeiIKICAgICAgICAgaWQ9InBhdGgyMy01LTUiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gNjEuNjI2NTY0LDExOC4zNDI5OSB2IDQuMTE1MjIgaCAzLjEwMjI1IGwgLTAuMDMxNywtNC4xNzg1NCB6IgogICAgICAgICBpZD0icGF0aDIzLTgiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gNjEuNjkwNDk0LDEyMy44NzY4NCB2IDQuMTE1MjIgaCAzLjEwMjI1IGwgL0uMDMxNywtNC4xNzg1NCB6IgogICAgICAgICBpZD0icGF0aDIzLTMtMyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA2MS43MTU5OTMsMTI5Ljc1NDM3IHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtNS01MiIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA1Ni44MTA2NiwxMTguNDA0ODggdiA0LjExNTIyIGggMy4xMDIyNSBsIC0wLjAzMTcsLTQuMTc4NTQgeiIKICAgICAgICAgaWQ9InBhdGgyMy04LTciIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gNTYuODc0NTksMTIzLjkzODczIHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtMy0zLTgiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gNTYuOTAwMDg5LDEyOS44MTYyNiB2IDQuMTE1MjIgaCAzLjEwMjI1IGwgLTAuMDMxNywtNC4xNzg1NCB6IgogICAgICAgICBpZD0icGF0aDIzLTUtNTItNCIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA1MC40ODgwNTksMTE4LjMzNzgxIHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtOC04IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDUwLjU1MTk4OSwxMjMuODcxNjYgdiA0LjExNTIyIGggMy4xMDIyNSBsIC0wLjAzMTcsLTQuMTc4NTQgeiIKICAgICAgICAgaWQ9InBhdGgyMy03LTMtNyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA1MC41Nzc0ODgsMTI5Ljc0OTE5IHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtNS01Mi04IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDQ1LjgxODE2NSwxMTguMzgwOCB2IDQuMTE1MjIgaCAzLjEwMjI1IGwgLTAuMDMxNywtNC4xNzg1NCB6IgogICAgICAgICBpZD0icGF0aDIzLTgtNCIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA0NS44ODIwOTUsMTIzLjkxNDY1IHYgNC4xMTUyMiBoIDMuMTAyMjUgbCAtMC4wMzE3LC00LjE3ODU0IHoiCiAgICAgICAgIGlkPSJwYXRoMjMtMy0zLTkpIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gNDUuOTA3NTk0LDEyOS43OTIxOCB2IDQuMTE1MjIgaCAzLjEwMjI1IGwgLTAuMDMxNywtNC4xNzg1NCB6IgogICAgICAgICBpZD0icGF0aDIzLTUtNTItMSIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA4Mi4zNjc4MTIsMTEyLjc4ODgyIC0wLjM3OTg2NSwtMS41MTk0NiAzLjU3NzA4LDAuMDMxNiAtMC4zNDgyMTEsMS40MjQ1IGggMy45ODg2MDIgbCAtMC4wOTQ5NywxNS40MTYyNyBIIDc4LjQxMDg2NSBsIDAuMDMxNjYsLTE1LjQxNjI3IHoiCiAgICAgICAgIGlkPSJwYXRoMjQiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gODIuMjcyODQ4LDExMi43MjU1MSAwLjUzODE0NCwxLjc3MjcxIC0yLjUwMDc5MSwwLjA5NSAwLjAzMTY1LDEyLjE4NzQgNi45NjQyMjgsLTAuMDMxNyAtMC4wNjMzMSwtMTIuMTU1NzQgLTIuNDY5MTM2LC0wLjAzMTcgMC40MTE1MjIsLTEuOTk0MzEiCiAgICAgICAgIGlkPSJwYXRoMjUiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gODcuMTQ3ODA2LDExNC41NjE1NCAtNi44Mzc2MDUsMC4wNjMzIgogICAgICAgICBpZD0icGF0aDI2IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDgwLjM0MTg1NSwxMTkuMDg4MjggNi44Mzc2MDYsLTAuMDMxNiIKICAgICAgICAgaWQ9InBhdGgyNyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSA4My42NjU2OTEsMTE5LjExOTk0IDAuMDk0OTcsNy41MDIzNyIKICAgICAgICAgaWQ9InBhdGgyOCIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAxMDMuMzQ5NTEsMTAxLjk5NTE4IC0wLjA0NjcsLTEwLjE1NzQ4NiAtMC44MTcyNywwLjAyMzM2IC0wLjY3NzE2LC0xLjgyMTM0MiAtNS42OTc1MzgsMC4wMjMzNCB2IDEzLjMwOTgwOCBsIDE0LjM2MDU4OCwtMC4wNDY3IDAuMDIzNCwtMTMuMzMzMTU5IC01LjcyMDg4LDAuMDIzMzYgLTAuMzk2OTYsMS43OTc5OTIgLTEuMDc0MTMsMC4wNDY3IgogICAgICAgICBpZD0icGF0aDI5IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDEwMS44MzE3Myw4OS45NDYyOTkgLTAuMDQ2NywtMS40MDEwMzIgMy4wMzU1OCwtMC4wNDY3IHYgMS40OTQ0MzYiCiAgICAgICAgIGlkPSJwYXRoMzAiIC8+PHBhdGgKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGQ9Im0gOTguMDQ4OTM5LDkxLjg4NDM5MyAxMC4zNjc2NDEsLTAuMDIzMzYgdiAxMC4xMTA3ODcgbCAtMTAuMzkwOTk0LDAuMDIzNCB6IgogICAgICAgICBpZD0icGF0aDMxIiAvPjxjaXJjbGUKICAgICAgICAgc3R5bGU9ImZpbGw6bm9uZTtmaWxsLW9wYWNpdHk6MTtzdHJva2U6IzAxMzI1OTtzdHJva2Utd2lkdGg6MC43O3N0cm9rZS1vcGFjaXR5OjEiCiAgICAgICAgIGlkPSJwYXRoMzIiCiAgICAgICAgIGN4PSIxMDMuMjkwOTUiCiAgICAgICAgIGN5PSI4MS43OTQ3ODUiCiAgICAgICAgIHI9IjEuNjM5NTM5IiAvPjxwYXRoCiAgICAgICAgIHN0eWxlPSJmaWxsOm5vbmU7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOiMwMTMyNTk7c3Ryb2tlLXdpZHRoOjAuNztzdHJva2Utb3BhY2l0eToxIgogICAgICAgICBkPSJtIDEwOC43NjIxMSw3NC4yODM1MDggMTMuMDI2ODEsLTAuMDI3OSIKICAgICAgICAgaWQ9InBhdGgzMyIKICAgICAgICAgc29kaXBvZGk6bm9kZXR5cGVzPSJjYyIgLz48cGF0aAogICAgICAgICBzdHlsZT0iZmlsbDpub25lO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDEzMjU5O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgZD0ibSAxMTAuNDgwMTcsMTI2LjA1NTY0IC0xLjYxMjk5LC0wLjAxMDUiCiAgICAgICAgIGlkPSJwYXRoMzQiCiAgICAgICAgIHNvZGlwb2RpOm5vZGV0eXBlcz0iY2MiIC8+PGcKICAgICAgICAgaWQ9InRleHQzNCIKICAgICAgICAgc3R5bGU9ImZvbnQtd2VpZ2h0OjMwMDtmb250LXNpemU6MjAuMzUyOXB4O2ZvbnQtZmFtaWx5OkdyYXBoaWs7LWlua3NjYXBlLWZvbnQtc3BlY2lmaWNhdGlvbjonR3JhcGhpayBMaWdodCc7bGV0dGVyLXNwYWNpbmc6MHB4O3RleHQtb3JpZW50YXRpb246dXByaWdodDtmaWxsOiMwMzMzNWE7c3Ryb2tlOiMwMjMxNTY7c3Ryb2tlLXdpZHRoOjIuMDE5MjYiCiAgICAgICAgIGFyaWEtbGFiZWw9IlZJTEEmIzEwO0hFRFZJS0EiPjxwYXRoCiAgICAgICAgICAgZD0ibSAxMzEuMjUwMzgsOTUuNDQ2NTI2IGggMS4zNDMyOSBsIDUuMTQ5MjksLTE0LjU1MjMyNCBoIC0xLjA1ODM1IGwgLTQuODQxNDYsMTIuMjU5NTA3IC00Ljc0NDc2LC0xMi4yNTk1MDcgaCAtMS4xMTk0MSB6IG0gOS4wNzczOCwwIGggMS4xMzk3NiBWIDgwLjg5NDIwMiBoIC0xLjEzOTc2IHogbSA0Ljk4NjQ2LDAgaCA4LjIwMjIyIHYgLTAuOTM2MjM0IGggLTcuMDYyNDYgdiAtMTMuNjE2MDkgaCAtMS4xMzk3NiB6IG0gOS41ODYyMywwIGggMS4wNzg3IGwgMS41ODc1MywtNC40NTcyODUgaCA2LjU1MzYzIGwgMS42MDc4OCw0LjQ1NzI4NSBoIDEuMTM5NzYgbCAtNS4yMzA2OSwtMTQuNTUyMzI0IGggLTEuNTA2MTIgeiBtIDUuODYxOTgsLTEyLjQ4MTA2NSAzLjAzMjI0LDcuMTA3ODk5IGggLTUuOTAyMzQgeiIKICAgICAgICAgICBpZD0icGF0aDM4IgogICAgICAgICAgIHNvZGlwb2RpOm5vZGV0eXBlcz0iY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjIiAvPjxwYXRoCiAgICAgICAgICAgZD0ibSAxMjcuMjYxMjEsMTIwLjg4NzY1IGggMS4xMzk3NyB2IC02LjgxODIyIGggOC41Njg1NyB2IDYuODE4MjIgaCAxLjEzOTc2IHYgLTE0LjU1MjMyIGggLTEuMTM5NzYgdiA2Ljc3NzUxIGggLTguNTY4NTcgdiAtNi43Nzc1MSBoIC0xLjEzOTc3IHogbSAxNC41OTMwNSwwIGggOC43MzE0IHYgLTAuOTM2MjMgaCAtNy41OTE2MyB2IC02LjA2NTE3IGggNS44NjE2MyB2IC0wLjkzNjIzIGggLTUuODYxNjMgdiAtNS42Nzg0NiBoIDcuMjI1MjcgdiAtMC45MzYyMyBoIC04LjM2NTA0IHogbSAxMi42NTk1MSwtMC45MzYyMyB2IC0xMi42Nzk4NiBoIDIuNTQ0MTEgYyA0LjI3NDExLDAgNi4xNjY5MywyLjYyNTUyIDYuMTY2OTMsNi4yMDc2MyB2IDAuMTYyODMgYyAwLDMuNzA0MjMgLTIuMDE0OTQsNi4zMDk0IC02LjE0NjU4LDYuMzA5NCB6IG0gLTEuMTM5NzcsMC45MzYyMyBoIDMuNzQ0OTQgYyA0jk2NjExLDAgNy4yODYzNCwtMy4xOTU0MSA3LjI4NjM0LC03LjIyNTI4IHYgLTAuMTgzMTggYyAwLC00LjA1MDIyIC0yLjQ0MjM1LC03LjE0Mzg2IC03LjI0NTY0LC03LjE0Mzg2IEggMTUzLjM3NCBaIG0gMTcuMzQwNjgsMCBoIDEuMzQzMjkgbCA1LjE0OTI4LC0xNC41NTIzMiBoIC0xLjA1ODM1IGwgLTQuNzIxODcsMTIuMzc4OTYgLTQuODY0MzQsLTEyLjM3ODk2IGggLTEuMTE5NDEgeiBtIDkuMDc3MzcsMCBoIDEuMTM5NzcgdiAtMTQuNTUyMzIgaCAtMS4xMzk3NyB6IG0gNC45ODY0NiwwIGggMS4xMzk3NyB2IC03LjM0NzQgbCA3LjMyNzA0LDcuMzQ3NCBoIDEuMzg0IGwgLTcuMzg4MSwtNy40Njk1MSA3LjA0MjEsLTcuMTAzMTcgaCAtMS4zMDI1OSBsIC03LjA2MjQ1LDcuMTg0NTggdiAtNy4xNjQyMiBoIC0xLjEzOTc3IHogbSAxMC45OTA1OSwwIGggMS4wNzg3IGwgMS41ODc1MywtNC40NTcyOCBoIDYuNTUzNjMgbCAxLjYwNzg4LDQuNDU3MjggaCAxLjEzOTc2IGwgLTUuMjMwNjksLTE0LjU1MjMyIGggLTEuNTA2MTIgeiBtIDUuOTQzMDQsLTEyLjUyMTYgMi45NTExNyw3LjE0ODQzIGggLTUuOTAyMzQgeiIKICAgICAgICAgICBpZD0icGF0aDM5IgogICAgICAgICAgIHNvZGlwb2RpOm5vZGV0eXBlcz0iY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2IiAvPjwvZz48ZwogICAgICAgICBpZD0iZzE3IgogICAgICAgICB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxLjU4NzUsLTQuNzYyNTAwMikiPjx0ZXh0CiAgICAgICAgICAgeG1sOnNwYWNlPSJwcmVzZXJ2ZSIKICAgICAgICAgICBzdHlsZT0iZm9udC1zdHlsZTpub3JtYWw7Zm9udC12YXJpYW50Om5vcm1hbDtmb250LXdlaWdodDpub3JtYWw7Zm9udC1zdHJldGNoOm5vcm1hbDtmb250LXNpemU6Ny4wNTU1NnB4O2xpbmUtaGVpZ2h0OjA7Zm9udC1mYW1pbHk6J0dyYXBoaWsgTWVkaXVtJzstaW5rc2NhcGUtZm9udC1zcGVjaWZpY2F0aW9uOidHcmFwaGlrIE1lZGl1bSwgJzt0ZXh0LWFsaWduOnN0YXJ0O2xldHRlci1zcGFjaW5nOjBweDt3cml0aW5nLW1vZGU6bHItdGI7ZGlyZWN0aW9uOmx0cjt0ZXh0LW9yaWVudGF0aW9uOnVwcmlnaHQ7dGV4dC1hbmNob3I6c3RhcnQ7ZmlsbDojMDMzMzVhO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDIzMTU2O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgICB4PSIxMjkuODk0ODgiCiAgICAgICAgICAgeT0iMTM2LjI2ODM2IgogICAgICAgICAgIGlkPSJ0ZXh0MzYiPjx0c3BhbgogICAgICAgICAgICAgc29kaXBvZGk6cm9sZT0ibGluZSIKICAgICAgICAgICAgIGlkPSJ0c3BhbjM2IgogICAgICAgICAgICAgc3R5bGU9ImZvbnQtc3R5bGU6bm9ybWFsO2ZvbnQtdmFyaWFudDpub3JtYWw7Zm9udC13ZWlnaHQ6bm9ybWFsO2ZvbnQtc3RyZXRjaDpub3JtYWw7Zm9udC1mYW1pbHk6R3JhcGhpazstaW5rc2NhcGUtZm9udC1zcGVjaWZpY2F0aW9uOkdyYXBoaWs7c3Ryb2tlLXdpZHRoOjAuNyIKICAgICAgICAgICAgIHg9IjEyOS44OTQ4OCIKICAgICAgICAgICAgIHk9IjEzNi4yNjgzNiI+UkVTVEFSVDwvdHNwYW4+PC90ZXh0Pjx0ZXh0CiAgICAgICAgICAgeG1sOnNwYWNlPSJwcmVzZXJ2ZSIKICAgICAgICAgICBzdHlsZT0iZm9udC1zdHlsZTpub3JtYWw7Zm9udC12YXJpYW50Om5vcm1hbDtmb250LXdlaWdodDpub3JtYWw7Zm9udC1zdHJldGNoOm5vcm1hbDtmb250LXNpemU6Ny4wNTU1NnB4O2xpbmUtaGVpZ2h0OjA7Zm9udC1mYW1pbHk6J0dyYXBoaWsgTWVkaXVtJzstaW5rc2NhcGUtZm9udC1zcGVjaWZpY2F0aW9uOidHcmFwaGlrIE1lZGl1bSwgJzt0ZXh0LWFsaWduOnN0YXJ0O2xldHRlci1zcGFjaW5nOjBweDt3cml0aW5nLW1vZGU6bHItdGI7ZGlyZWN0aW9uOmx0cjt0ZXh0LW9yaWVudGF0aW9uOnVwcmlnaHQ7dGV4dC1hbmNob3I6c3RhcnQ7ZmlsbDojMDMzMzVhO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTojMDIzMTU2O3N0cm9rZS13aWR0aDowLjc7c3Ryb2tlLW9wYWNpdHk6MSIKICAgICAgICAgICB4PSIxNzAuNTAwNzMiCiAgICAgICAgICAgeT0iMTM2LjQxMTk2IgogICAgICAgICAgIGlkPSJ0ZXh0MzciPjx0c3BhbgogICAgICAgICAgICAgc29kaXBvZGk6cm9sZT0ibGluZSIKICAgICAgICAgICAgIGlkPSJ0c3BhbjM3IgogICAgICAgICAgICAgc3R5bGU9ImZvbnQtc3R5bGU6bm9ybWFsO2ZvbnQtdmFyaWFudDpub3JtYWw7Zm9udC13ZWlnaHQ6bm9ybWFsO2ZvbnQtc3RyZXRjaDpub3JtYWw7Zm9udC1mYW1pbHk6R3JhcGhpazstaW5rc2NhcGUtZm9udC1zcGVjaWZpY2F0aW9uOkdyYXBoaWs7c3Ryb2tlLXdpZHRoOjAuNyIKICAgICAgICAgICAgIHg9IjE3MC41MDA3MyIKICAgICAgICAgICAgIHk9IjEzNi40MTE5NiI+VFJBRElDRTwvdHNwYW4+PC90ZXh0PjxlbGxpcHNlCiAgICAgICAgICAgc3R5bGU9ImZpbGw6IzAzMzM1YTtzdHJva2U6IzAyMzE1NjtzdHJva2Utd2lkdGg6MC40MTQ0NzkiCiAgICAgICAgICAgaWQ9InBhdGgxNyIKICAgICAgICAgICBjeD0iMTY1LjUzMzI2IgogICAgICAgICAgIGN5PSIxMzMuOTM0NTQiCiAgICAgICAgICAgcng9IjAuOTk3Njg5NjYiCiAgICAgICAgICAgcnk9IjAuOTY2MDExNTIiIC8+PC9nPjwvZz48L2c+PC9zdmc+Cg==";

const footer = () => `
  <div style="margin-top: 48px; padding-top: 32px; border-top: 1px solid #e5e5e0; color: ${colors.stone600}; font-size: 14px; text-align: center;">
    <div style="margin-bottom: 16px;">
      <img src="${LOGO_BASE64}" alt="Vila Hedvika" style="height: 40px; width: auto;" />
    </div>
    <p style="margin: 0; font-weight: 600; color: ${colors.stone900};">Vila Hedvika</p>
    <p style="margin: 4px 0;">Nové Hrady, Česká republika</p>
    <p style="margin: 12px 0;">
      <a href="https://www.vila-hedvika.net" style="color: ${colors.primary}; text-decoration: none; font-weight: 500;">www.vila-hedvika.net</a>
      <span style="margin: 0 8px; color: #d1d5db;">|</span>
      <a href="mailto:info@vila-hedvika.net" style="color: ${colors.primary}; text-decoration: none; font-weight: 500;">info@vila-hedvika.net</a>
    </p>
  </div>
`;

async function fetchQrCodeBase64(bankAccount: string, amount: number, variableSymbol: string) {
  try {
    const [account, bank] = bankAccount.split('/');
    const url = `https://api.paylibo.com/paylibo/generator/czech/image?acc=${account}%2F${bank}&am=${amount}&cc=CZK&vs=${variableSymbol}&size=250`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const arrayBuffer = await response.arrayBuffer();
    // btoa is available in Cloudflare Workers / Edge Runtime
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
    const contentType = response.headers.get('content-type') || 'image/png';
    return `data:${contentType};base64,${base64}`;
  } catch (e) {
    console.error('QR Code fetch error:', e);
    return null;
  }
}

function processTemplate(template: string, data: EmailData) {
  return template
    .replace(/{{firstName}}/g, data.firstName)
    .replace(/{{lastName}}/g, data.lastName)
    .replace(/{{dateFrom}}/g, new Date(data.dateFrom).toLocaleDateString('cs-CZ'))
    .replace(/{{dateTo}}/g, new Date(data.dateTo).toLocaleDateString('cs-CZ'))
    .replace(/{{price}}/g, data.totalPrice.toLocaleString('cs-CZ') + ' Kč')
    .replace(/{{variableSymbol}}/g, data.variableSymbol)
    .replace(/{{bankAccount}}/g, data.bankAccount || '')
    .replace(/\n/g, '<br>');
}

export async function getBilingualEmailHtml(data: EmailData) {
  const { bankAccount, totalPrice, variableSymbol, templateCs, templateEn } = data;
  
  const defaultCs = `Dobrý den, děkujeme za Vaši rezervaci v termínu {{dateFrom}} - {{dateTo}}.`;
  const defaultEn = `Hello, thank you for your reservation for the dates {{dateFrom}} - {{dateTo}}.`;

  const processedCs = processTemplate(templateCs || defaultCs, data);
  const processedEn = processTemplate(templateEn || defaultEn, data);

  let qrCodeHtml = '';
  if (bankAccount && totalPrice > 0 && variableSymbol) {
    const qrBase64 = await fetchQrCodeBase64(bankAccount, totalPrice, variableSymbol);
    if (qrBase64) {
      qrCodeHtml = `
        <div style="margin: 40px 0; text-align: center; background-color: ${colors.stone100}; padding: 32px; border-radius: 16px;">
          <h3 style="color: ${colors.primary}; margin-top: 0; margin-bottom: 20px; font-size: 18px; letter-spacing: -0.025em;">QR platba / QR Payment</h3>
          <div style="background: white; display: inline-block; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb;">
            <img src="${qrBase64}" alt="QR platba" style="width: 200px; height: 200px; display: block;" />
          </div>
          <div style="margin-top: 20px; font-size: 14px; color: ${colors.stone600}; line-height: 1.5;">
            <p style="margin: 0;">Číslo účtu: <strong>${bankAccount}</strong></p>
            <p style="margin: 4px 0;">Variabilní symbol: <strong>${variableSymbol}</strong></p>
            <p style="margin: 4px 0;">Částka: <strong>${totalPrice.toLocaleString('cs-CZ')} Kč</strong></p>
          </div>
        </div>
      `;
    }
  }

  return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Vila Hedvika</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: ${colors.stone900};">
      <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <div style="background-color: ${colors.white}; border-radius: 24px; padding: 48px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e5e5e0;">
          <div style="text-align: center; margin-bottom: 40px;">
            <img src="${LOGO_BASE64}" alt="Vila Hedvika" style="height: 60px; width: auto;" />
          </div>
          
          <div style="font-size: 16px; line-height: 1.6; color: ${colors.stone900};">
            ${processedCs}
          </div>

          <div style="border-top: 1px dashed #e5e7eb; margin: 32px 0; padding-top: 16px; color: #9ca3af; font-size: 12px; text-align: center; text-transform: uppercase; letter-spacing: 0.05em;">
            English version below
          </div>

          <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone600};">
            ${processedEn}
          </div>

          ${qrCodeHtml}
          
          ${footer()}
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function getAdminEmailHtml(data: EmailData) {
  const { firstName, lastName, email, phone, dateFrom, dateTo, totalPrice, variableSymbol, baseUrl } = data;
  
  return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: ${colors.stone900};">
      <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <div style="background-color: ${colors.white}; border-radius: 24px; padding: 48px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e5e5e0;">
          <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 24px; letter-spacing: -0.025em;">Nová rezervace na webu</h2>
          <p style="color: ${colors.stone600}; font-size: 16px;">V systému byla vytvořena nová rezervace.</p>
          
          <div style="background-color: ${colors.stone100}; padding: 24px; border-radius: 16px; margin: 32px 0;">
            <h3 style="margin-top: 0; color: ${colors.primary}; font-size: 18px;">Detaily hosta</h3>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Jméno:</strong> ${firstName} ${lastName}</p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Email:</strong> <a href="mailto:${email}" style="color: ${colors.primary};">${email}</a></p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Telefon:</strong> ${phone}</p>
            
            <h3 style="margin-top: 24px; color: ${colors.primary}; font-size: 18px;">Detaily ubytování</h3>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Termín:</strong> ${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Cena:</strong> ${totalPrice.toLocaleString('cs-CZ')} Kč</p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Variabilní symbol:</strong> ${variableSymbol}</p>
          </div>
          
          <div style="text-align: center; margin-top: 32px;">
            <a href="${baseUrl}/cs/admin" style="display: inline-block; background-color: ${colors.primary}; color: white; padding: 14px 32px; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; transition: background-color 0.2s;">Přejít do administrace</a>
          </div>
          
          ${footer()}
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function getCancelEmailHtml(data: EmailData, isAdmin: boolean = false) {
  const { firstName, lastName, dateFrom, dateTo } = data;
  const title = isAdmin ? 'Rezervace byla zrušena' : 'Vaše rezervace byla zrušena';
  const intro = isAdmin 
    ? `Host <strong>${firstName} ${lastName}</strong> zrušil svou rezervaci.`
    : `Dobrý den, Vaše rezervace ve Vile Hedvika byla úspěšně zrušena.`;

  return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: ${colors.stone900};">
      <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <div style="background-color: ${colors.white}; border-radius: 24px; padding: 48px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e5e5e0;">
          <div style="text-align: center; margin-bottom: 40px;">
            <img src="${LOGO_BASE64}" alt="Vila Hedvika" style="height: 60px; width: auto;" />
          </div>
          
          <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 24px; letter-spacing: -0.025em; text-align: center;">${title}</h2>
          <p style="color: ${colors.stone600}; font-size: 16px; text-align: center;">${intro}</p>
          
          <div style="background-color: #fee2e2; padding: 24px; border-radius: 16px; margin: 32px 0; text-align: center;">
            <p style="margin: 0; font-size: 14px; color: #991b1b;"><strong>Termín:</strong> ${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
          </div>
          
          <p style="text-align: center; color: ${colors.stone600}; margin-top: 32px;">Doufáme, že se u nás ubytujete jindy!</p>
          
          ${footer()}
        </div>
      </div>
    </body>
    </html>
  `;
}

export async function getPaidEmailHtml(data: EmailData) {
  const { firstName, dateFrom, dateTo } = data;

  return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: ${colors.stone900};">
      <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <div style="background-color: ${colors.white}; border-radius: 24px; padding: 48px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e5e5e0;">
          <div style="text-align: center; margin-bottom: 40px;">
            <img src="${LOGO_BASE64}" alt="Vila Hedvika" style="height: 60px; width: auto;" />
          </div>
          
          <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 24px; letter-spacing: -0.025em; text-align: center;">Platba přijata</h2>
          <p style="color: ${colors.stone600}; font-size: 16px; text-align: center;">Dobrý den, pane/paní ${firstName},</p>
          <p style="color: ${colors.stone600}; font-size: 16px; text-align: center;">s radostí Vám oznamujeme, že jsme přijali platbu za Vaši rezervaci.</p>
          
          <div style="background-color: #f0fdf4; padding: 24px; border-radius: 16px; margin: 32px 0; text-align: center; border: 1px solid #bbf7d0;">
            <p style="margin: 0; font-size: 16px; color: #166534;">Potvrzený termín:</p>
            <p style="margin: 8px 0 0 0; font-size: 20px; font-weight: 700; color: #166534;">${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
          </div>
          
          <p style="text-align: center; color: ${colors.stone600}; margin-top: 32px;">Vaše rezervace je nyní plně potvrzena. Těšíme se na Vás!</p>
          
          ${footer()}
        </div>
      </div>
    </body>
    </html>
  `;
}

// Ensure the older function also returns the new bilingual version
export async function getClientEmailHtml(data: EmailData) {
  return await getBilingualEmailHtml(data);
}
