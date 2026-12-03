local http = require("neocloud:http")

http.on_request(function(req)
	if req.method == "GET" and req.path == "/api/health" then
		return { status = "ok" }
	end
	if req.method == "GET" and (req.path == "/api/services") then
		return http.response(503, {
			status = "unavailable",
			code = "service-provider-unavailable",
			error = "This node has no service manager provider. Registration is unavailable.",
		})
	end
	return http.response(404, { error = "Not found." })
end)
