import React from "react";
import {
  Drawer,
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  IconButton,
  Menu,
  MenuItem,
} from "@mui/material";
import {
  MdToday,
  MdInsights,
  MdCalendarToday,
  MdPeople,
  MdSchedule,
  MdMessage,
  MdSettings,
  MdSwapHoriz,
  MdAccountCircle,
  MdMoreVert,
  MdClose,
  MdTune,
  MdHelpOutline,
  MdAccessTime,
  MdFileDownload,
  MdPalette,
  MdApartment,
} from "react-icons/md";
import logo from "../../assets/logos/wiserShifts-logo-dark.svg";
import { useAuth } from "../../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { darken, useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import ChangePasswordModal from "../Auth/ChangePasswordModal";
import BuildingSwitcher from "./BuildingSwitcher";
import { useGroup } from "../../utils/group";

function Sidebar({ mobileOpen, onMobileClose }) {
  const { user, facilityPreferences, can, publicBranding, hasFeature, session } =
    useAuth();
  // People with a group role get the community switcher and the group overview.
  const inGroup = Boolean(session?.groupRole);
  const { group } = useGroup(inGroup);
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up("sm"));
  const sidebarBg = publicBranding?.secondaryColor || "#111827";
  const sidebarText = theme.palette.getContrastText(sidebarBg);
  const primaryColor = publicBranding?.primaryColor || "#2563eb";
  const [anchorEl, setAnchorEl] = useState(null);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const menuOpen = Boolean(anchorEl);

  const trackingEnabled = Boolean(facilityPreferences?.timeTracking?.enabled);
  const canViewFacilityPreferences =
    can("facility_preferences.view") || can("facility_preferences.manage");

  const menuItems = [
    ...(inGroup
      ? [{ id: "group", icon: MdApartment, label: "Group overview", to: "/group" }]
      : []),
    { id: "today", icon: MdToday, label: "Today", to: "/dashboard" },
    ...(can("labor.view")
      ? [{ id: "labor", icon: MdInsights, label: "Labor", to: "/labor" }]
      : []),
    ...(can("coverage.manage")
      ? [
          {
            id: "weekly-needs",
            icon: MdTune,
            label: "Weekly Needs",
            to: "/staffing-template",
          },
        ]
      : []),
    ...(can("schedule.manage")
      ? [
          {
            id: "schedule-builder",
            icon: MdCalendarToday,
            label: "Schedule Builder",
            to: "/schedule",
          },
        ]
      : [
          {
            id: "schedule",
            icon: MdCalendarToday,
            label: "My Schedule",
            to: "/schedule",
          },
        ]),
    ...(can("staff.manage")
      ? [
          {
            id: "staff",
            icon: MdPeople,
            label: "Staff",
            to: "/staffs",
          },
        ]
      : []),
    ...(can("staff.view")
      ? [
          {
            id: "members",
            icon: MdAccountCircle,
            label: "Team members",
            to: "/members",
          },
        ]
      : []),
    ...(canViewFacilityPreferences
      ? [
          {
            id: "facility-preferences",
            icon: MdTune,
            label: "Facility Preferences",
            to: "/facility-preferences",
          },
        ]
      : []),
    ...(can("tenant.settings") && hasFeature("branding")
      ? [
          {
            id: "tenant-branding",
            icon: MdPalette,
            label: "Tenant Branding",
            to: "/tenant-branding",
          },
        ]
      : []),
    ...(can("timeoff.review")
      ? [
          {
            id: "timeoff-decisions",
            icon: MdSchedule,
            label: "Time Off Decisions",
            to: "/timeoff-decisions",
          },
        ]
      : []),
    ...(can("schedule.view")
      ? [
          {
            id: "swap-requests",
            icon: MdSwapHoriz,
            label: "Shift Swaps",
            to: "/swap-requests",
          },
        ]
      : []),
    ...(trackingEnabled && hasFeature("timeClock")
      ? [
          {
            id: can("staff.view") ? "attendance" : "time-tracking",
            icon: MdAccessTime,
            label: can("staff.view") ? "Attendance" : "Time Tracking",
            to: "/time-tracking",
          },
        ]
      : []),
    ...(can("staff.view") && hasFeature("timesheets")
      ? [
          {
            id: "payroll-exports",
            icon: MdFileDownload,
            label: "Payroll Exports",
            to: "/payroll-exports",
          },
        ]
      : []),
    ...(hasFeature("messaging")
      ? [{ id: "messages", icon: MdMessage, label: "Messages", to: "/messages" }]
      : []),
    ...(can("billing.manage")
      ? [
          {
            id: "subscription",
            icon: MdSettings,
            label: "Plan & Billing",
            to: "/billing",
          },
        ]
      : []),
  ];
  const activePath = location.pathname;

  return (
    <Drawer
      variant={isMdUp ? "permanent" : "temporary"}
      open={isMdUp ? true : Boolean(mobileOpen)}
      onClose={() => onMobileClose && onMobileClose()}
      ModalProps={{ keepMounted: true }}
      sx={{
        width: 260,
        flexShrink: 0,
        zIndex: (theme) => theme.zIndex.appBar - 1,
        "& .MuiDrawer-paper": {
          width: 260,
          boxSizing: "border-box",
          bgcolor: sidebarBg,
          color: sidebarText,
          borderRight: `1px solid ${theme.palette.action.disabledBackground}`,
        },
      }}
    >
      {/* Logo / Header */}
      <Box
        sx={{
          p: 2,
          borderBottom: `1px solid ${theme.palette.action.disabledBackground}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            component="img"
            src={publicBranding?.logoUrl || logo}
            alt={publicBranding?.displayName || "Wisershifts logo"}
            sx={{
              width: 180,
              maxHeight: 48,
              height: "auto",
              display: "block",
              objectFit: "contain",
            }}
          />
        </Box>
        {!isMdUp && (
          <IconButton
            onClick={() => onMobileClose && onMobileClose()}
            sx={{ color: "white" }}
          >
            <MdClose />
          </IconButton>
        )}
      </Box>

      {inGroup && <BuildingSwitcher group={group} textColor={sidebarText} />}

      {/* Navigation */}
      <Box sx={{ flex: 1, overflowY: "auto", p: 2 }}>
        <List sx={{ p: 0 }}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.to;

            return (
              <ListItem key={item.id} disablePadding sx={{ mb: 0.25 }}>
                <ListItemButton
                  onClick={() => navigate(item.to)}
                  sx={{
                    borderRadius: 2,
                    px: 1.25,
                    py: 0.65,
                    gap: 0.75,
                    color: sidebarText,
                    bgcolor: isActive ? primaryColor : "transparent",
                    transition: "background-color 0.2s ease",
                    "&:hover": {
                      bgcolor: isActive
                        ? darken(primaryColor, 0.12)
                        : theme.palette.action.hover,
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 24, color: "inherit" }}>
                    <Icon size={16} />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: "0.74rem" }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>

      {/* Help Section */}
      <Box sx={{ px: 2, pb: 1 }}>
        <List sx={{ p: 0 }}>
          <ListItem disablePadding>
            <ListItemButton
              onClick={() => navigate("/how-to-use")}
              sx={{
                borderRadius: 2,
                px: 1.25,
                py: 0.65,
                gap: 0.75,
                color: sidebarText,
                bgcolor:
                  activePath === "/how-to-use" ? primaryColor : "transparent",
                transition: "background-color 0.2s ease",
                "&:hover": {
                  bgcolor:
                    activePath === "/how-to-use"
                      ? darken(primaryColor, 0.12)
                      : theme.palette.action.hover,
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 24, color: "inherit" }}>
                <MdHelpOutline size={16} />
              </ListItemIcon>
              <ListItemText
                primary="How to Use"
                primaryTypographyProps={{ fontSize: "0.74rem" }}
              />
            </ListItemButton>
          </ListItem>
        </List>
      </Box>

      {/* User Footer */}
      <Box
        sx={{
          p: 2,
          borderTop: `1px solid ${theme.palette.action.disabledBackground}`,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: 2,
            py: 1.5,
            position: "relative",
          }}
        >
          <Avatar
            sx={{
              bgcolor: primaryColor,
              color: theme.palette.getContrastText(primaryColor),
              width: 40,
              height: 40,
            }}
          >
            <MdAccountCircle size={24} />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="body2"
              sx={{
                color: sidebarText,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {user?.name || "Staff User"}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: sidebarText,
                opacity: 0.72,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                display: "block",
              }}
            >
              {user?.email || ""}
            </Typography>
          </Box>
          <IconButton
            size="small"
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{ color: sidebarText, "&:hover": { opacity: 0.8 } }}
          >
            <MdMoreVert size={18} />
          </IconButton>
        </Box>

        <Menu
          anchorEl={anchorEl}
          open={menuOpen}
          onClose={() => setAnchorEl(null)}
          PaperProps={{
            sx: {
              bgcolor: sidebarBg,
              color: sidebarText,
            },
          }}
        >
          <MenuItem
            onClick={() => {
              setChangePasswordOpen(true);
              setAnchorEl(null);
            }}
            sx={{
              "&:hover": { bgcolor: theme.palette.action.hover },
            }}
          >
            Change Password
          </MenuItem>
        </Menu>
      </Box>

      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />
    </Drawer>
  );
}

export default Sidebar;
