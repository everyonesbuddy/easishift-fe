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
  Collapse,
  Tooltip,
} from "@mui/material";
import {
  MdToday,
  MdInsights,
  MdCalendarToday,
  MdPeople,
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
  MdViewWeek,
  MdEventBusy,
  MdCreditCard,
  MdExpandMore,
  MdAdminPanelSettings,
  MdHowToVote,
  MdHowToReg,
  MdAssignmentInd,
} from "react-icons/md";
import logo from "../../assets/logos/wiserShifts-logo-dark.svg";
import { useAuth } from "../../context/AuthContext";
import useIndustry from "../../hooks/useIndustry";
import { MENU_ORDER } from "../../config/industries";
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

  const { industry, terms } = useIndustry();
  const baseMenuItems = [
    { id: "today", icon: MdToday, label: "Today", to: "/dashboard" },
    ...(can("labor.view")
      ? [{ id: "labor", icon: MdInsights, label: "Labor", to: "/labor" }]
      : []),
    ...(can("coverage.manage")
      ? [
          {
            id: "weekly-needs",
            icon: MdViewWeek,
            label: terms.needs,
            to: "/staffing-template",
          },
        ]
      : []),
    ...(can("schedule.manage")
      ? [
          {
            id: "schedule-builder",
            icon: MdCalendarToday,
            label: terms.schedule,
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
            label: terms.staff,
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
    ...(can("timeoff.review")
      ? [
          {
            id: "timeoff-decisions",
            icon: MdEventBusy,
            label: terms.timeOff,
            to: "/timeoff-decisions",
          },
        ]
      : []),
    ...(can("schedule.view") && facilityPreferences?.specialAssignments?.enabled
      ? [
          {
            id: "special-assignments",
            icon: MdAssignmentInd,
            label: "Special Assignments",
            to: "/special-assignments",
          },
        ]
      : []),
    ...(can("schedule.view") && facilityPreferences?.overtime?.approvalRoles?.length
      ? [
          {
            id: "pickup-approvals",
            icon: MdHowToReg,
            label: "Pickup Approvals",
            to: "/pickup-approvals",
          },
        ]
      : []),
    ...(can("schedule.manage") && facilityPreferences?.bidding?.enabled
      ? [
          {
            id: "bidding",
            icon: MdHowToVote,
            label: "Bidding",
            to: "/bidding",
          },
        ]
      : []),
    ...(can("schedule.view")
      ? [
          {
            id: "swap-requests",
            icon: MdSwapHoriz,
            label: terms.swaps,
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
  ];
  // Facility setup and billing: visited now and then, so tucked into one
  // "Settings" row that opens in place (and stays open on those pages).
  // Industry menu order (healthcare keeps the original order).
  const order = MENU_ORDER[industry];
  const menuItems = order
    ? [...baseMenuItems].sort((a, b) => {
        const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
        return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
      })
    : baseMenuItems;
  const settingsItems = [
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
    ...(can("billing.manage")
      ? [
          {
            id: "subscription",
            icon: MdCreditCard,
            label: "Plan & Billing",
            to: "/billing",
          },
        ]
      : []),
  ];
  const activePath = location.pathname;
  const inSettings = settingsItems.some((item) => item.to === activePath);
  const [settingsOpen, setSettingsOpen] = useState(inSettings);
  const showSettings = settingsOpen || inSettings;

  const navButtonSx = (active) => ({
    borderRadius: 2,
    px: 1.25,
    py: 0.55,
    gap: 0.75,
    color: sidebarText,
    bgcolor: active ? primaryColor : "transparent",
    transition: "background-color 0.2s ease",
    "&:hover": {
      bgcolor: active ? darken(primaryColor, 0.12) : theme.palette.action.hover,
    },
  });
  // Group pages: the whole group, kept apart from the community's own pages.
  const groupTab = activePath === "/group" ? new URLSearchParams(location.search).get("tab") || "overview" : null;
  const groupItems = inGroup
    ? [
        { id: "group", icon: MdApartment, label: "Group overview", to: "/group", active: groupTab === "overview" },
        ...(group?.canManage
          ? [{ id: "group-manage", icon: MdAdminPanelSettings, label: "Manage group", to: "/group?tab=communities", active: Boolean(groupTab && groupTab !== "overview") }]
          : []),
      ]
    : [];
  const sectionLabelSx = {
    fontSize: 10.5,
    fontWeight: 600,
    letterSpacing: "0.06em",
    opacity: 0.6,
    color: sidebarText,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  };

  const navItem = (item, indent = false) => {
    const Icon = item.icon;
    return (
      <ListItem key={item.id} disablePadding sx={{ mb: 0.25 }}>
        <ListItemButton
          onClick={() => navigate(item.to)}
          sx={{ ...navButtonSx(item.active ?? activePath === item.to), ...(indent ? { pl: 3.25 } : {}) }}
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
  };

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
          px: 2,
          py: 1.25,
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
              width: 160,
              maxHeight: 40,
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

      {inGroup && (
        <Box sx={{ px: 2, pt: 1.25, pb: 1.25, borderBottom: `1px solid ${theme.palette.action.disabledBackground}` }}>
          <Typography component="div" sx={sectionLabelSx}>
            {(group?.group?.name || "Your group").toUpperCase()}
          </Typography>
          <List sx={{ p: 0, mt: 0.5 }}>{groupItems.map((item) => navItem(item))}</List>
        </Box>
      )}
      {inGroup && <BuildingSwitcher group={group} textColor={sidebarText} label="COMMUNITY" />}

      {/* Navigation (scrolls only on short screens, with a thin bar) */}
      <Box
        data-nav
        sx={{
          flex: 1,
          overflowY: "auto",
          px: 2,
          py: 1.25,
          scrollbarWidth: "thin",
          scrollbarColor: "rgba(255,255,255,0.18) transparent",
          "&::-webkit-scrollbar": { width: 6 },
          "&::-webkit-scrollbar-thumb": { bgcolor: "rgba(255,255,255,0.18)", borderRadius: 3 },
        }}
      >
        <List sx={{ p: 0 }}>
          {menuItems.map((item) => navItem(item))}
          {settingsItems.length > 0 && (
            <>
              <ListItem disablePadding sx={{ mb: 0.25 }}>
                <ListItemButton
                  onClick={() => setSettingsOpen((v) => !v)}
                  aria-expanded={showSettings}
                  sx={navButtonSx(false)}
                >
                  <ListItemIcon sx={{ minWidth: 24, color: "inherit" }}>
                    <MdSettings size={16} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Settings"
                    primaryTypographyProps={{ fontSize: "0.74rem" }}
                  />
                  <MdExpandMore
                    size={16}
                    style={{
                      opacity: 0.7,
                      transition: "transform 0.2s ease",
                      transform: showSettings ? "rotate(180deg)" : "none",
                    }}
                  />
                </ListItemButton>
              </ListItem>
              <Collapse in={showSettings} timeout="auto" unmountOnExit>
                <List sx={{ p: 0 }}>
                  {settingsItems.map((item) => navItem(item, true))}
                </List>
              </Collapse>
            </>
          )}
        </List>
      </Box>

      {/* User Footer */}
      <Box
        sx={{
          px: 2,
          py: 1,
          borderTop: `1px solid ${theme.palette.action.disabledBackground}`,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            px: 0.5,
            py: 0.5,
            position: "relative",
          }}
        >
          <Avatar
            sx={{
              bgcolor: primaryColor,
              color: theme.palette.getContrastText(primaryColor),
              width: 32,
              height: 32,
            }}
          >
            <MdAccountCircle size={20} />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="body2"
              sx={{
                color: sidebarText,
                fontSize: "0.8rem",
                lineHeight: 1.3,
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
                fontSize: "0.7rem",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                display: "block",
              }}
            >
              {user?.email || ""}
            </Typography>
          </Box>
          <Tooltip title="How to use WiserShifts">
            <IconButton
              size="small"
              aria-label="How to use"
              onClick={() => navigate("/how-to-use")}
              sx={{
                color: sidebarText,
                bgcolor: activePath === "/how-to-use" ? primaryColor : "transparent",
                "&:hover": { opacity: 0.8 },
              }}
            >
              <MdHelpOutline size={18} />
            </IconButton>
          </Tooltip>
          <IconButton
            size="small"
            aria-label="Account menu"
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
